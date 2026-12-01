"use client";

import { Check } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { CATEGORY_ICONS } from "@/components/icons";
import { fade, noFlash } from "@/components/motion";
import Sheet from "@/components/Sheet";
import { playSound } from "@/lib/feedback";
import { list, t, tn, type Key } from "@/lib/i18n";
import { amountToField, currencySymbol, parseAmount } from "@/lib/money";
import { COLORS, LIGHT_COLORS } from "@/lib/palette";
import {
  deleteCategory,
  deleteItem,
  deleteSubcategory,
  renameItem,
  renameSubcategory,
  updateCategory,
  useStore,
} from "@/lib/store";
import type { State } from "@/lib/types";

export type ManageTarget = {
  kind: "category" | "subcategory" | "item";
  id: string;
};

const TEXT: Record<ManageTarget["kind"], { title: Key; edit: Key; remove: Key }> = {
  category: { title: "manage.category", edit: "manage.editCategory", remove: "manage.deleteCategory" },
  subcategory: { title: "manage.subcategory", edit: "manage.editSubcategory", remove: "manage.deleteSubcategory" },
  item: { title: "manage.item", edit: "manage.editItem", remove: "manage.deleteItem" },
};

function find(state: State, target: ManageTarget) {
  if (target.kind === "category") return state.categories.find((c) => c.id === target.id);
  if (target.kind === "subcategory") return state.subcategories.find((s) => s.id === target.id);
  return state.items.find((i) => i.id === target.id);
}

/** Aviso com tudo o que desaparece ao apagar */
function cascadeWarning(state: State, target: ManageTarget): string {
  const items =
    target.kind === "item"
      ? state.items.filter((i) => i.id === target.id)
      : state.items.filter((i) => (target.kind === "category" ? i.categoryId : i.subcategoryId) === target.id);
  const ids = new Set(items.map((i) => i.id));
  const entries = state.entries.filter((e) => ids.has(e.itemId)).length;
  const subs = target.kind === "category" ? state.subcategories.filter((s) => s.categoryId === target.id).length : 0;
  const parts = [
    subs > 0 ? tn("manage.subcategories", subs) : "",
    target.kind !== "item" && items.length > 0 ? tn("manage.items", items.length) : "",
    entries > 0 ? tn("manage.entries", entries) : "",
  ].filter(Boolean);
  return parts.length ? t("manage.alsoDeletes", { list: list(parts) }) : t("manage.noUndo");
}

type Props = {
  target: ManageTarget;
  onClose: () => void;
};

/** Nome, ícone, cor e orçamento (categorias) e apagar, num formulário ao estilo iOS */
export default function ManageSheet({ target, onClose }: Props) {
  const state = useStore();
  const current = find(state, target);
  // versão inicial: deixa a folha sair animada depois de apagar
  const [initial] = useState(current);
  const entity = current ?? initial;
  const category = entity && "kind" in entity ? entity : undefined;
  const [name, setName] = useState(entity?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "tag");
  const [color, setColor] = useState(category?.color ?? "gray");
  const [budget, setBudget] = useState(category?.budget ? amountToField(category.budget) : "");
  const [confirming, setConfirming] = useState(false);
  if (!entity) return null;

  const text = TEXT[target.kind];
  const valid = name.trim().length > 0;

  function save() {
    const n = name.trim();
    if (!n) return;
    if (target.kind === "category") {
      updateCategory(target.id, { name: n, icon, color, budget: parseAmount(budget) || undefined });
    } else if (target.kind === "subcategory") {
      renameSubcategory(target.id, n);
    } else {
      renameItem(target.id, n);
    }
    onClose();
  }

  function remove() {
    playSound("delete");
    if (target.kind === "category") deleteCategory(target.id);
    else if (target.kind === "subcategory") deleteSubcategory(target.id);
    else deleteItem(target.id);
    onClose();
  }

  return (
    <Sheet label={t(text.edit)} onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={onClose} className="px-1 py-1 text-[17px] text-accent">
            {t("common.cancel")}
          </button>
          <h2 className="text-[17px] font-semibold">{t(text.title)}</h2>
          <button
            onClick={save}
            disabled={!valid}
            className="px-1 py-1 text-[17px] font-semibold text-accent disabled:text-ink-4"
          >
            {t("common.save")}
          </button>
        </div>

        <div className="space-y-6">
          {category && (
            <div className="flex justify-center">
              <motion.div
                key={`${icon}-${color}`}
                {...noFlash}
                initial={{ scale: 0.85 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                <CategoryGlyph category={{ icon, color }} size={72} />
              </motion.div>
            </div>
          )}

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
            placeholder={t("common.name")}
            aria-label={t("common.name")}
            enterKeyHint="done"
            className="w-full rounded-[14px] bg-s2 px-4 py-3.5 text-center text-[17px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
          />

          {category && (
            <>
              <div className="grid grid-cols-6 gap-3 rounded-[20px] bg-s2 p-4">
                {COLORS.map((c) => (
                  <button
                    key={c.key}
                    aria-label={t(`color.${c.key}`)}
                    aria-pressed={color === c.key}
                    onClick={() => setColor(c.key)}
                    className="press grid aspect-square place-items-center rounded-full"
                    style={{
                      background: c.hex,
                      boxShadow: color === c.key ? `0 0 0 3px var(--s2), 0 0 0 5px ${c.hex}` : undefined,
                    }}
                  >
                    {color === c.key && (
                      <Check size={16} weight="bold" className={LIGHT_COLORS.has(c.key) ? "text-black/70" : "text-white"} />
                    )}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-6 gap-2 rounded-[20px] bg-s2 p-3">
                {CATEGORY_ICONS.map(({ key, icon: Glyph }) => (
                  <button
                    key={key}
                    aria-label={key}
                    aria-pressed={icon === key}
                    onClick={() => setIcon(key)}
                    className={`press grid aspect-square place-items-center rounded-full transition-colors ${
                      icon === key ? "bg-accent text-on-accent" : "bg-fill text-ink-2"
                    }`}
                  >
                    <Glyph size={20} weight="fill" />
                  </button>
                ))}
              </div>

              <div>
                <label className="flex items-center gap-3 rounded-[14px] bg-s2 px-4 py-3.5">
                  <span className="flex-1 text-[17px]">{t("manage.budget")}</span>
                  <input
                    value={budget}
                    onChange={(e) => setBudget(e.target.value.replace(/[^\d,.]/g, ""))}
                    inputMode="decimal"
                    placeholder={t("common.none")}
                    aria-label={t("manage.budget")}
                    className="tnum w-24 bg-transparent text-end text-[17px] outline-none placeholder:text-ink-4"
                  />
                  <span className="text-[17px] text-ink-3">{currencySymbol()}</span>
                </label>
                <p className="mt-2 px-4 text-[13px] text-ink-3">{t("manage.budgetHint")}</p>
              </div>
            </>
          )}

          <div className="overflow-hidden rounded-[14px] bg-s2">
            <AnimatePresence mode="wait" initial={false}>
              {confirming ? (
                <motion.div key="confirm" {...fade(0, 0.15)} className="p-4">
                  <p className="text-[15px] text-ink-2">{cascadeWarning(state, target)}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setConfirming(false)}
                      className="press h-11 flex-1 rounded-full bg-s3 text-[16px] font-medium"
                    >
                      {t("common.cancel")}
                    </button>
                    <button
                      onClick={remove}
                      className="press h-11 flex-1 rounded-full bg-crit text-[16px] font-semibold text-white"
                    >
                      {t("common.delete")}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="ask"
                  {...fade(0, 0.15)}
                  onClick={() => setConfirming(true)}
                  className="w-full px-4 py-3.5 text-center text-[17px] text-danger active:bg-s3"
                >
                  {t(text.remove)}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
