"use client";

import { Repeat, Trash } from "@phosphor-icons/react";
import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, type PointerEvent } from "react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { collapse } from "@/components/motion";
import { isRTL, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Category, Entry, Item, Subcategory } from "@/lib/types";

type Props = {
  entry: Entry;
  item?: Item;
  category?: Category;
  sub?: Subcategory;
  /** Texto por baixo do nome (por omissão: categoria · subcategoria) */
  detail?: string;
  onClick: () => void;
  /** Deslizar para a esquerda mostra "Apagar" (como no Mail do iPhone) */
  onDelete?: () => void;
  /** O "Apagar" está à mostra (só numa linha de cada vez) */
  open?: boolean;
  /** Começou a deslizar: as outras linhas fecham */
  onSwipeStart?: () => void;
  /** Acabou de deslizar: ficou aberta ou fechada */
  onOpenChange?: (open: boolean) => void;
};

/** Largura do botão "Apagar" */
const ACTION = 88;
const SNAP = { type: "spring", stiffness: 520, damping: 46 } as const;

type Drag = { id: number; x0: number; y0: number; base: number; axis: "x" | "y" | null; time: number; last: number; speed: number };

/** Linha de um registo, como os movimentos da Carteira do iPhone; entra e sai a deslizar */
export default function EntryRow({ entry, item, category, sub, detail, onClick, onDelete, open = false, onSwipeStart, onOpenChange }: Props) {
  const x = useMotionValue(0);
  const drag = useRef<Drag | null>(null);
  // depois de deslizar, o toque não abre o registo
  const swiped = useRef(false);

  // abre ou fecha quando a lista manda (outra linha abriu, tocaram noutra, mudou o mês)
  useEffect(() => {
    const controls = animate(x, open ? -ACTION * (isRTL() ? -1 : 1) : 0, SNAP);
    return () => controls.stop();
  }, [open, x]);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (!onDelete || e.button !== 0) return;
    const side = isRTL() ? -1 : 1;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: x.get() * side, axis: null, time: e.timeStamp, last: e.clientX, speed: 0 };
    swiped.current = false;
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const side = isRTL() ? -1 : 1;
    const dx = (e.clientX - d.x0) * side;
    const dy = e.clientY - d.y0;
    // decide o sentido nos primeiros píxeis: na vertical deixa a lista fazer scroll
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.axis === "y") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      swiped.current = true;
      onSwipeStart?.();
    }
    if (d.axis !== "x") return;
    const dt = e.timeStamp - d.time;
    if (dt > 0) d.speed = ((e.clientX - d.last) * side) / dt;
    d.time = e.timeStamp;
    d.last = e.clientX;
    // para lá do botão (ou para a direita) custa mais, como um elástico
    let pos = d.base + dx;
    if (pos > 0) pos /= 4;
    else if (pos < -ACTION) pos = -ACTION + (pos + ACTION) / 3;
    x.set(pos * side);
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.axis !== "x") return;
    const side = isRTL() ? -1 : 1;
    const pos = x.get() * side;
    // um gesto rápido decide; se não, conta se passou de metade do botão
    const next = d.speed < -0.3 ? true : d.speed > 0.3 ? false : pos < -ACTION / 2;
    animate(x, next ? -ACTION * side : 0, SNAP);
    onOpenChange?.(next);
  }

  return (
    <motion.li
      {...collapse}
      className="relative overflow-hidden after:absolute after:bottom-0 after:start-[62px] after:end-0 after:h-px after:bg-sep last:after:hidden"
    >
      {onDelete && (
        // por trás da linha: vermelho até meio, com o "Apagar" na parte que fica à mostra
        <button
          onClick={onDelete}
          tabIndex={open ? 0 : -1}
          aria-hidden={!open}
          className="absolute inset-y-0 end-0 flex w-1/2 justify-end bg-crit text-white"
        >
          <span className="flex h-full w-[88px] flex-col items-center justify-center gap-0.5 text-[13px] font-medium">
            <Trash size={20} weight="fill" />
            {t("common.delete")}
          </span>
        </button>
      )}
      <motion.div
        style={{ x, touchAction: onDelete ? "pan-y" : undefined }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (!swiped.current) return;
          swiped.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="relative bg-s1"
      >
        <button
          onClick={onClick}
          className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors active:bg-s2"
        >
          <CategoryGlyph category={category} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16px]">{item?.name ?? t("common.deletedItem")}</span>
            <span className="block truncate text-[13px] text-ink-3">
              {detail ?? `${category?.name ?? ""}${sub ? ` · ${sub.name}` : ""}`}
            </span>
          </span>
          {entry.recurringId && (
            <Repeat size={14} weight="bold" aria-label={t("entries.subscription")} className="shrink-0 text-ink-3" />
          )}
          <span className="tnum shrink-0 text-[16px]">{formatMoney(entry.amount)}</span>
        </button>
      </motion.div>
    </motion.li>
  );
}
