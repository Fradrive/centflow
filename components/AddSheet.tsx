"use client";

import { CaretLeft } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import AddTile from "@/components/AddTile";
import AutoHeight from "@/components/AutoHeight";
import CategoryGlyph from "@/components/CategoryGlyph";
import { AmountPanel, useAmount } from "@/components/Keypad";
import { noFlash } from "@/components/motion";
import Sheet from "@/components/Sheet";
import { isRTL, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { addCategory, addItem } from "@/lib/store";
import type { Item, State } from "@/lib/types";

export type NewExpense = {
  itemId: string;
  amount: number;
  date: string;
  repeat: boolean;
};

type Props = {
  state: State;
  today: string;
  /** Item já escolhido (quando se toca num item da categoria) */
  itemId?: string;
  onSave: (expense: NewExpense) => void;
  onClose: () => void;
};

type Step = "amount" | "category" | "item";

const STEPS: Step[] = ["amount", "category", "item"];

/** Passos a deslizar como numa navegação (o que sai usa sempre a direção mais recente) */
const stepVariants = {
  enter: (shift: number) => ({ opacity: 0, x: shift }),
  center: { opacity: 1, x: 0 },
  exit: (shift: number) => ({ opacity: 0, x: -shift }),
};

/** Nova despesa: valor → categoria → item (ou só o valor, se o item já vier escolhido) */
export default function AddSheet({ state, today, itemId, onSave, onClose }: Props) {
  const amount = useAmount();
  const [date, setDate] = useState(today);
  const [repeat, setRepeat] = useState(false);
  const [step, setStep] = useState<Step>("amount");
  const [direction, setDirection] = useState(1);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const fixedItem = itemId ? state.items.find((i) => i.id === itemId) : undefined;
  const category = state.categories.find((c) => c.id === (fixedItem?.categoryId ?? categoryId));

  function go(next: Step) {
    setDirection(STEPS.indexOf(next) > STEPS.indexOf(step) ? 1 : -1);
    setStep(next);
    setAdding(false);
  }

  function save(item: Item) {
    onSave({ itemId: item.id, amount: amount.cents, date, repeat });
  }

  const items = state.items.filter((i) => i.categoryId === categoryId);
  const groups = [
    { id: "", name: "", items: items.filter((i) => !i.subcategoryId) },
    ...state.subcategories
      .filter((s) => s.categoryId === categoryId)
      .map((s) => ({ id: s.id, name: s.name, items: items.filter((i) => i.subcategoryId === s.id) })),
  ].filter((g) => g.items.length > 0);

  const back = (to: Step, label: string) => (
    <button onClick={() => go(to)} className="flex items-center gap-0.5 py-1 text-[17px] text-accent">
      <CaretLeft size={18} weight="bold" mirrored={isRTL()} />
      {label}
    </button>
  );

  let body;
  if (step === "amount") {
    body = (
      <>
        <div className="flex items-center gap-3">
          {fixedItem ? (
            <>
              <CategoryGlyph category={category} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-ink-3">{category?.name}</p>
                <h2 className="truncate text-[20px] font-semibold leading-tight">{fixedItem.name}</h2>
              </div>
            </>
          ) : (
            <h2 className="flex-1 text-center text-[17px] font-semibold">{t("add.title")}</h2>
          )}
        </div>
        <AmountPanel
          text={amount.text}
          onKey={amount.press}
          today={today}
          date={date}
          onDate={setDate}
          maxDate={today}
          repeat={repeat}
          onRepeat={fixedItem ? setRepeat : undefined}
        />
        <button
          disabled={amount.cents <= 0}
          onClick={() => (fixedItem ? save(fixedItem) : go("category"))}
          className="press mt-4 h-[52px] w-full rounded-full bg-accent text-[17px] font-semibold text-on-accent disabled:opacity-35"
        >
          {fixedItem
            ? amount.cents > 0
              ? t("common.saveAmount", { amount: formatMoney(amount.cents) })
              : t("common.save")
            : t("add.chooseCategory")}
        </button>
      </>
    );
  } else if (step === "category") {
    body = (
      <>
        <div className="mb-4 flex items-center justify-between">
          {back("amount", t("add.amount"))}
          <span className="tnum text-[17px] font-semibold">{formatMoney(amount.cents)}</span>
        </div>
        <h2 className="mb-3 text-[22px] font-bold">{t("add.category")}</h2>
        <div className="grid grid-cols-3 gap-2">
          {state.categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCategoryId(c.id);
                go("item");
              }}
              className="press flex flex-col items-center gap-2 rounded-[20px] bg-s2 px-2 py-4 active:bg-s3"
            >
              <CategoryGlyph category={c} size={44} />
              <span className="w-full truncate text-center text-[13px] font-medium">{c.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-2">
          <AddTile
            active={adding}
            onOpen={() => setAdding(true)}
            onClose={() => setAdding(false)}
            label={t("add.newCategory")}
            placeholder={t("add.categoryName")}
            onSubmit={(name) => {
              setCategoryId(addCategory(name));
              go("item");
            }}
          />
        </div>
      </>
    );
  } else {
    body = (
      <>
        <div className="mb-4 flex items-center justify-between">
          {back("category", t("add.categories"))}
          <span className="tnum text-[17px] font-semibold">{formatMoney(amount.cents)}</span>
        </div>
        <div className="mb-3 flex items-center gap-3">
          <CategoryGlyph category={category} size={34} />
          <h2 className="min-w-0 truncate text-[22px] font-bold">{category?.name}</h2>
        </div>
        {groups.length === 0 ? (
          <p className="py-4 text-center text-[15px] text-ink-3">{t("add.noItems")}</p>
        ) : (
          <div className="space-y-4">
            {groups.map((g) => (
              <div key={g.id || "direct"}>
                {g.name && (
                  <p className="mb-1.5 px-1 text-[13px] uppercase tracking-[0.04em] text-ink-3">{g.name}</p>
                )}
                {/* cada item é um botão: tocar regista logo a despesa */}
                <div className="grid grid-cols-2 gap-2">
                  {g.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => save(item)}
                      className="press min-h-[52px] truncate rounded-[16px] bg-s2 px-4 py-3 text-start text-[16px] font-medium active:bg-s3"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-3">
          <AddTile
            active={adding}
            onOpen={() => setAdding(true)}
            onClose={() => setAdding(false)}
            label={t("add.newItem")}
            placeholder={t("add.itemName")}
            onSubmit={(name) => {
              if (!categoryId) return;
              const id = addItem(categoryId, name);
              onSave({ itemId: id, amount: amount.cents, date, repeat });
            }}
          />
        </div>
      </>
    );
  }

  const shift = (isRTL() ? -1 : 1) * direction * 56;

  return (
    <Sheet label={t("add.title")} onClose={onClose}>
      <AutoHeight>
        <AnimatePresence mode="popLayout" initial={false} custom={shift}>
          <motion.div
            key={step}
            {...noFlash}
            custom={shift}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 420, damping: 40, opacity: { duration: 0.18 } }}
            className="w-full px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            {body}
          </motion.div>
        </AnimatePresence>
      </AutoHeight>
    </Sheet>
  );
}
