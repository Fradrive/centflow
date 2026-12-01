"use client";

import { DotsSixVertical, PencilSimple } from "@phosphor-icons/react";
import { AnimatePresence, Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import AddTile from "@/components/AddTile";
import CategoryGlyph from "@/components/CategoryGlyph";
import { BackButton, Chevron, EditToggle } from "@/components/NavButtons";
import LargeTitle from "@/components/LargeTitle";
import { collapse } from "@/components/motion";
import type { ManageTarget } from "@/components/ManageSheet";
import { monthKey, monthName } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { sumBy } from "@/lib/stats";
import { addCategory, reorderCategories } from "@/lib/store";
import type { Category, State } from "@/lib/types";

type Props = {
  state: State;
  month: string;
  onBack: () => void;
  onOpen: (categoryId: string) => void;
  onManage: (target: ManageTarget) => void;
};

function Row({
  category,
  index,
  total,
  editing,
  onPress,
}: {
  category: Category;
  /** Lugar na lista: a linha só anima a posição quando isto muda (reordenar, apagar) */
  index: number;
  total: number;
  editing: boolean;
  onPress: () => void;
}) {
  const drag = useDragControls();
  return (
    <Reorder.Item
      value={category.id}
      dragListener={false}
      dragControls={drag}
      // só se arrasta em Editar: um elemento arrastável volta a medir-se sempre que a página
      // se redesenha, e ao voltar de uma categoria as linhas animavam de lado
      drag={editing ? "y" : false}
      layoutDependency={index}
      {...collapse}
      className="relative overflow-hidden bg-s1 after:absolute after:bottom-0 after:start-[64px] after:end-0 after:h-px after:bg-sep last:after:hidden"
      whileDrag={{
        scale: 1.03,
        boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
        zIndex: 10,
      }}
    >
      <div className="flex items-center">
        <button
          onClick={onPress}
          className="flex min-w-0 flex-1 items-center gap-3 py-3 ps-4 text-start active:bg-s2"
        >
          <span className={editing ? "jiggle" : undefined}>
            <CategoryGlyph category={category} size={34} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px]">{category.name}</span>
            {category.budget ? (
              <span className="block text-[13px] text-ink-3">
                {t("categories.budget", { amount: formatMoney(category.budget) })}
              </span>
            ) : null}
          </span>
          {editing ? (
            <PencilSimple
              size={18}
              weight="bold"
              className="shrink-0 text-accent"
            />
          ) : (
            <>
              <span className="tnum shrink-0 text-[15px] text-ink-2">
                {total > 0 ? formatMoney(total) : ""}
              </span>
              <Chevron className="me-4 shrink-0 text-ink-4" />
            </>
          )}
        </button>
        {editing && (
          <span
            onPointerDown={(e) => drag.start(e)}
            aria-label={t("categories.move", { name: category.name })}
            className="grid h-12 w-12 shrink-0 cursor-grab touch-none place-items-center text-ink-3"
          >
            <DotsSixVertical size={22} weight="bold" />
          </span>
        )}
      </div>
    </Reorder.Item>
  );
}

/** Lista das categorias; em Editar treme, deixa reordenar e editar nome, ícone e cor */
export default function Categories({
  state,
  month,
  onBack,
  onOpen,
  onManage,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const catOf = new Map(state.items.map((i) => [i.id, i.categoryId]));
  const byCat = sumBy(
    state.entries.filter((e) => monthKey(e.date) === month),
    (e) => catOf.get(e.itemId),
  );

  return (
    <>
      <LargeTitle
        title={t("categories.title")}
        subtitle={t("categories.subtitle", { month: monthName(month) })}
        leading={<BackButton onClick={onBack} />}
        trailing={
          <EditToggle
            editing={editing}
            onClick={() => {
              setEditing((e) => !e);
              setAdding(false);
            }}
          />
        }
      />

      {editing && (
        <p className="fade-up mt-3 px-1 text-[13px] text-ink-3">
          {t("categories.editHint")}
        </p>
      )}

      <Reorder.Group
        axis="y"
        values={state.categories.map((c) => c.id)}
        onReorder={reorderCategories}
        className="fade-up mt-4 overflow-hidden rounded-[20px] bg-s1"
      >
        <AnimatePresence initial={false}>
          {state.categories.map((c, i) => (
            <Row
              key={c.id}
              index={i}
              category={c}
              total={byCat.get(c.id) ?? 0}
              editing={editing}
              onPress={() =>
                editing
                  ? onManage({ kind: "category", id: c.id })
                  : onOpen(c.id)
              }
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>

      {editing && (
        <div className="mt-4">
          <AddTile
            active={adding}
            onOpen={() => setAdding(true)}
            onClose={() => setAdding(false)}
            label={t("categories.new")}
            placeholder={t("categories.namePlaceholder")}
            onSubmit={addCategory}
          />
        </div>
      )}
    </>
  );
}
