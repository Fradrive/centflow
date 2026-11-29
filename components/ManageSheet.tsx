"use client";

import { Check } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { CATEGORY_ICONS } from "@/components/icons";
import Sheet from "@/components/Sheet";
import { amountToText, currencySymbol, parseAmount } from "@/lib/money";
import { COLORS } from "@/lib/palette";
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

const NOUN = {
  category: "categoria",
  subcategory: "subcategoria",
  item: "item",
} as const;

function find(state: State, t: ManageTarget) {
  if (t.kind === "category") return state.categories.find((c) => c.id === t.id);
  if (t.kind === "subcategory")
    return state.subcategories.find((s) => s.id === t.id);
  return state.items.find((i) => i.id === t.id);
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function joinPT(parts: string[]): string {
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

/** Aviso com tudo o que desaparece ao apagar */
function cascadeWarning(state: State, t: ManageTarget): string {
  const items =
    t.kind === "item"
      ? state.items.filter((i) => i.id === t.id)
      : state.items.filter(
          (i) => (t.kind === "category" ? i.categoryId : i.subcategoryId) === t.id,
        );
  const ids = new Set(items.map((i) => i.id));
  const entries = state.entries.filter((e) => ids.has(e.itemId)).length;
  const subs =
    t.kind === "category"
      ? state.subcategories.filter((s) => s.categoryId === t.id).length
      : 0;
  const parts = [
    subs > 0 ? plural(subs, "subcategoria", "subcategorias") : "",
    t.kind !== "item" && items.length > 0
      ? plural(items.length, "item", "itens")
      : "",
    entries > 0 ? plural(entries, "registo", "registos") : "",
  ].filter(Boolean);
  return parts.length
    ? `Apaga também ${joinPT(parts)}. Não dá para desfazer.`
    : "Não dá para desfazer.";
}

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 },
};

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
  const [budget, setBudget] = useState(
    category?.budget ? amountToText(category.budget) : "",
  );
  const [confirming, setConfirming] = useState(false);
  if (!entity) return null;

  const noun = NOUN[target.kind];
  const valid = name.trim().length > 0;

  function save() {
    const n = name.trim();
    if (!n) return;
    if (target.kind === "category") {
      updateCategory(target.id, {
        name: n,
        icon,
        color,
        budget: parseAmount(budget) || undefined,
      });
    } else if (target.kind === "subcategory") {
      renameSubcategory(target.id, n);
    } else {
      renameItem(target.id, n);
    }
    onClose();
  }

  function remove() {
    if (target.kind === "category") deleteCategory(target.id);
    else if (target.kind === "subcategory") deleteSubcategory(target.id);
    else deleteItem(target.id);
    onClose();
  }

  return (
    <Sheet label={`Editar ${noun}`} onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={onClose} className="px-1 py-1 text-[17px] text-accent">
            Cancelar
          </button>
          <h2 className="text-[17px] font-semibold first-letter:uppercase">{noun}</h2>
          <button
            onClick={save}
            disabled={!valid}
            className="px-1 py-1 text-[17px] font-semibold text-accent disabled:text-ink-4"
          >
            Guardar
          </button>
        </div>

        <div className="space-y-6">
          {category && (
            <div className="flex justify-center">
              <motion.div key={`${icon}-${color}`} initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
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
            placeholder="Nome"
            aria-label="Nome"
            enterKeyHint="done"
            className="w-full rounded-[14px] bg-s2 px-4 py-3.5 text-center text-[17px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
          />

          {category && (
            <>
              <div className="grid grid-cols-6 gap-3 rounded-[20px] bg-s2 p-4">
                {COLORS.map((c) => (
                  <button
                    key={c.key}
                    aria-label={c.name}
                    aria-pressed={color === c.key}
                    onClick={() => setColor(c.key)}
                    className="press grid aspect-square place-items-center rounded-full"
                    style={{
                      background: c.hex,
                      boxShadow: color === c.key ? `0 0 0 3px var(--s2), 0 0 0 5px ${c.hex}` : undefined,
                    }}
                  >
                    {color === c.key && <Check size={16} weight="bold" className="text-black/70" />}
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
                  <span className="flex-1 text-[17px]">Orçamento mensal</span>
                  <input
                    value={budget}
                    onChange={(e) => setBudget(e.target.value.replace(/[^\d,.]/g, ""))}
                    inputMode="decimal"
                    placeholder="Nenhum"
                    aria-label="Orçamento mensal"
                    className="tnum w-24 bg-transparent text-right text-[17px] outline-none placeholder:text-ink-4"
                  />
                  <span className="text-[17px] text-ink-3">{currencySymbol()}</span>
                </label>
                <p className="mt-2 px-4 text-[13px] text-ink-3">
                  A barra fica amarela a partir de 85% e vermelha quando passas o limite.
                </p>
              </div>
            </>
          )}

          <div className="overflow-hidden rounded-[14px] bg-s2">
            <AnimatePresence mode="wait" initial={false}>
              {confirming ? (
                <motion.div key="confirm" {...fade} className="p-4">
                  <p className="text-[15px] text-ink-2">{cascadeWarning(state, target)}</p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setConfirming(false)} className="press h-11 flex-1 rounded-full bg-s3 text-[16px] font-medium">
                      Cancelar
                    </button>
                    <button onClick={remove} className="press h-11 flex-1 rounded-full bg-crit text-[16px] font-semibold text-white">
                      Apagar
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="ask"
                  {...fade}
                  onClick={() => setConfirming(true)}
                  className="w-full px-4 py-3.5 text-center text-[17px] text-danger active:bg-s3"
                >
                  Apagar {noun}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
