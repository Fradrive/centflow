"use client";

import { PencilSimple, Warning } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import AddTile from "@/components/AddTile";
import CategoryGlyph from "@/components/CategoryGlyph";
import type { ManageTarget } from "@/components/ManageSheet";
import { collapse, pop } from "@/components/motion";
import { useReady } from "@/components/useReady";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { addItem, addSubcategory } from "@/lib/store";
import type { Category, Item, Subcategory } from "@/lib/types";

type Props = {
  category: Category;
  subcategories: Subcategory[];
  items: Item[];
  byItem: Map<string, number>;
  editing: boolean;
  /** Campo de nome aberto: "item:<cat>[:<sub>]" ou "sub:<cat>" */
  adding: string | null;
  onAdding: (key: string | null) => void;
  onTapItem: (id: string) => void;
  onManage: (target: ManageTarget) => void;
  index: number;
  /** Sem cabeçalho nem orçamento (na página da categoria) */
  bare?: boolean;
};

function Tile({
  item,
  total,
  editing,
  onPress,
}: {
  item: Item;
  total: number;
  editing: boolean;
  onPress: () => void;
}) {
  return (
    <button
      onClick={onPress}
      className={`press relative h-full min-h-[64px] w-full rounded-[20px] bg-s1 px-4 py-3 text-start active:bg-s2 ${
        editing ? "jiggle" : ""
      }`}
    >
      <span className="block truncate text-[15px] font-semibold">
        {item.name}
      </span>
      <span
        className={`tnum mt-0.5 block text-[14px] ${
          total > 0 ? "text-ink-2" : "text-ink-4"
        }`}
      >
        <span key={total} className={total > 0 ? "pop" : undefined}>
          {formatMoney(total)}
        </span>
      </span>
      {editing && (
        <span className="absolute -end-1 -top-1 grid h-[22px] w-[22px] place-items-center rounded-full bg-s3 text-ink shadow-[0_2px_6px_rgba(0,0,0,0.4)]">
          <PencilSimple size={12} weight="bold" />
        </span>
      )}
    </button>
  );
}

function EditButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="press grid h-8 w-8 shrink-0 place-items-center rounded-full bg-fill text-accent"
    >
      <PencilSimple size={15} weight="bold" />
    </button>
  );
}

/** Barra do orçamento: cor de destaque, amarela a partir de 85%, vermelha acima do limite */
export function BudgetMeter({
  spent,
  budget,
}: {
  spent: number;
  budget: number;
}) {
  const ready = useReady(true);
  const ratio = spent / budget;
  const level = ratio > 1 ? "over" : ratio >= 0.85 ? "near" : "ok";
  const color =
    level === "over"
      ? "var(--crit)"
      : level === "near"
        ? "var(--warn)"
        : "var(--accent)";
  return (
    <div className="mb-3 px-1">
      <div className="h-[5px] overflow-hidden rounded-full bg-s2">
        <div
          className="h-full rounded-full"
          style={{
            width: `${(ready ? Math.min(ratio, 1) : 0) * 100}%`,
            background: color,
            transition: "width 0.9s var(--ease-out), background-color 0.3s",
          }}
        />
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-3">
        {level !== "ok" && (
          <Warning size={14} weight="fill" style={{ color }} />
        )}
        {level === "over"
          ? t("budget.over", { amount: formatMoney(spent - budget) })
          : t("budget.left", { left: formatMoney(budget - spent), total: formatMoney(budget) })}
      </p>
    </div>
  );
}

export default function CategorySection(props: Props) {
  const { category: cat, subcategories, items, byItem, editing } = props;
  const { adding, onAdding, onTapItem, onManage, index, bare } = props;
  const totalOf = (list: Item[]) =>
    list.reduce((s, i) => s + (byItem.get(i.id) ?? 0), 0);
  const catTotal = totalOf(items);
  const slot = (key: string) => ({
    active: adding === key,
    onOpen: () => onAdding(key),
    onClose: () => onAdding(null),
  });
  const tiles = (list: Item[]) => (
    <AnimatePresence initial={false}>
      {list.map((item, i) => (
        // só anima a posição quando um mosaico muda de lugar (não quando a página se mexe)
        <motion.div key={item.id} layout layoutDependency={i} {...pop}>
          <Tile
            item={item}
            total={byItem.get(item.id) ?? 0}
            editing={editing}
            onPress={() =>
              editing
                ? onManage({ kind: "item", id: item.id })
                : onTapItem(item.id)
            }
          />
        </motion.div>
      ))}
    </AnimatePresence>
  );
  const direct = items.filter((i) => !i.subcategoryId);

  return (
    <section className="fade-up" style={{ "--i": index } as CSSProperties}>
      <div
        className={`mb-2.5 flex items-center gap-2.5 px-1 ${bare ? "hidden" : ""}`}
      >
        <CategoryGlyph category={cat} size={28} />
        <h2 className="min-w-0 flex-1 truncate text-[17px] font-semibold">
          {cat.name}
        </h2>
        {editing ? (
          <EditButton
            label={t("section.edit", { name: cat.name })}
            onClick={() => onManage({ kind: "category", id: cat.id })}
          />
        ) : (
          catTotal > 0 && (
            <span className="tnum text-[15px] text-ink-2">
              {formatMoney(catTotal)}
            </span>
          )
        )}
      </div>

      {!bare && cat.budget ? (
        <BudgetMeter spent={catTotal} budget={cat.budget} />
      ) : null}

      {!editing && items.length === 0 && (
        <p className="px-1 text-[14px] text-ink-4">{t("section.noItems")}</p>
      )}

      {(direct.length > 0 || editing) && (
        <div className="grid grid-cols-2 gap-2">
          {tiles(direct)}
          {editing && (
            <AddTile
              {...slot(`item:${cat.id}`)}
              label={t("section.item")}
              placeholder={t("common.name")}
              onSubmit={(name) => addItem(cat.id, name)}
            />
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {subcategories.map((sub) => {
          const subItems = items.filter((i) => i.subcategoryId === sub.id);
          if (!editing && subItems.length === 0) return null;
          const subTotal = totalOf(subItems);
          return (
            <motion.div
              key={sub.id}
              {...collapse}
              className="overflow-hidden pt-3"
            >
              <div className="mb-2 flex min-h-8 items-center justify-between gap-2 px-1">
                <h3 className="truncate text-[13px] font-medium uppercase tracking-[0.04em] text-ink-3">
                  {sub.name}
                </h3>
                {editing ? (
                  <EditButton
                    label={t("section.edit", { name: sub.name })}
                    onClick={() =>
                      onManage({ kind: "subcategory", id: sub.id })
                    }
                  />
                ) : (
                  subTotal > 0 && (
                    <span className="tnum text-[13px] text-ink-3">
                      {formatMoney(subTotal)}
                    </span>
                  )
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {tiles(subItems)}
                {editing && (
                  <AddTile
                    {...slot(`item:${cat.id}:${sub.id}`)}
                    label={t("section.item")}
                    placeholder={t("common.name")}
                    onSubmit={(name) => addItem(cat.id, name, sub.id)}
                  />
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {editing && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <AddTile
            {...slot(`sub:${cat.id}`)}
            label={t("section.subcategory")}
            placeholder={t("section.subcategory")}
            onSubmit={(name) => addSubcategory(cat.id, name)}
          />
        </div>
      )}
    </section>
  );
}
