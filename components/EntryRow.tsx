"use client";

import { Repeat } from "@phosphor-icons/react";
import { motion } from "motion/react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { collapse } from "@/components/motion";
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
};

/** Linha de um registo, como os movimentos da Carteira do iPhone; entra e sai a deslizar */
export default function EntryRow({ entry, item, category, sub, detail, onClick }: Props) {
  return (
    <motion.li
      {...collapse}
      className="relative overflow-hidden after:absolute after:bottom-0 after:left-[62px] after:right-0 after:h-px after:bg-sep last:after:hidden"
    >
      <button
        onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-s2"
      >
        <CategoryGlyph category={category} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px]">{item?.name ?? "Item apagado"}</span>
          <span className="block truncate text-[13px] text-ink-3">
            {detail ?? `${category?.name ?? ""}${sub ? ` · ${sub.name}` : ""}`}
          </span>
        </span>
        {entry.recurringId && (
          <Repeat size={14} weight="bold" aria-label="Subscrição" className="shrink-0 text-ink-3" />
        )}
        <span className="tnum shrink-0 text-[16px]">{formatMoney(entry.amount)}</span>
      </button>
    </motion.li>
  );
}
