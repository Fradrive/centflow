"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import AnimatedMoney from "@/components/AnimatedMoney";
import CategoryGlyph from "@/components/CategoryGlyph";
import { BackButton, Chevron, EditToggle } from "@/components/NavButtons";
import CategorySection, { BudgetMeter } from "@/components/CategorySection";
import LargeTitle from "@/components/LargeTitle";
import { collapse } from "@/components/motion";
import type { ManageTarget } from "@/components/ManageSheet";
import { monthKey, monthName, shortDate } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { SUBSCRIPTIONS_ID } from "@/lib/seed";
import { sumBy } from "@/lib/stats";
import type { State } from "@/lib/types";

type Props = {
  state: State;
  categoryId: string;
  month: string;
  onBack: () => void;
  onTapItem: (itemId: string) => void;
  onManage: (target: ManageTarget) => void;
  onSubscription: (recurringId: string) => void;
};

/** Uma categoria: total do mês, orçamento, itens (toca para registar) e, em Subscrições, a lista delas */
export default function CategoryDetail(props: Props) {
  const {
    state,
    categoryId,
    month,
    onBack,
    onTapItem,
    onManage,
    onSubscription,
  } = props;
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return null;

  const items = state.items.filter((i) => i.categoryId === categoryId);
  const itemIds = new Set(items.map((i) => i.id));
  const byItem = sumBy(
    state.entries.filter(
      (e) => monthKey(e.date) === month && itemIds.has(e.itemId),
    ),
    (e) => e.itemId,
  );
  const total = [...byItem.values()].reduce((s, v) => s + v, 0);
  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const subscriptions =
    categoryId === SUBSCRIPTIONS_ID
      ? [...state.recurring].sort((a, b) => a.next.localeCompare(b.next))
      : [];

  return (
    <>
      <LargeTitle
        title={category.name}
        leading={<BackButton onClick={onBack} />}
        trailing={
          <EditToggle
            editing={editing}
            onClick={() => {
              setEditing((e) => !e);
              setAdding(null);
            }}
          />
        }
      />

      <section className="fade-up mt-4 rounded-[20px] bg-s1 p-4">
        <div className="flex items-center gap-3">
          <CategoryGlyph category={category} size={44} />
          <div>
            <p className="text-[13px] text-ink-3">
              {t("category.spentIn", { month: monthName(month) })}
            </p>
            <AnimatedMoney
              cents={total}
              className="font-rounded block text-[30px] font-bold leading-tight"
            />
          </div>
        </div>
        {category.budget ? (
          <div className="mt-3">
            <BudgetMeter spent={total} budget={category.budget} />
          </div>
        ) : null}
      </section>

      <div className="mt-8">
        <CategorySection
          bare
          index={1}
          category={category}
          subcategories={state.subcategories.filter(
            (s) => s.categoryId === categoryId,
          )}
          items={items}
          byItem={byItem}
          editing={editing}
          adding={adding}
          onAdding={setAdding}
          onTapItem={onTapItem}
          onManage={onManage}
        />
      </div>

      {categoryId === SUBSCRIPTIONS_ID && (
        <section className="fade-up mt-8">
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="text-[20px] font-bold">{t("category.subscriptions")}</h2>
            <span className="tnum text-[15px] text-ink-3">
              {t("category.perMonth", { amount: formatMoney(subscriptions.reduce((s, r) => s + r.amount, 0)) })}
            </span>
          </div>
          {subscriptions.length === 0 ? (
            <p className="rounded-[20px] bg-s1 px-4 py-5 text-center text-[15px] text-ink-3">
              {t("category.noSubscriptions")}
            </p>
          ) : (
            <ul className="overflow-hidden rounded-[20px] bg-s1">
              <AnimatePresence initial={false}>
                {subscriptions.map((r) => {
                  const item = itemById.get(r.itemId);
                  return (
                    <motion.li
                      key={r.id}
                      {...collapse}
                      className="relative overflow-hidden after:absolute after:bottom-0 after:start-[62px] after:end-0 after:h-px after:bg-sep last:after:hidden"
                    >
                      <button
                        onClick={() => onSubscription(r.id)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors active:bg-s2"
                      >
                        <CategoryGlyph
                          category={item && catById.get(item.categoryId)}
                          size={32}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px]">
                            {item?.name ?? t("common.deletedItem")}
                          </span>
                          <span className="block truncate text-[13px] text-ink-3">
                            {t("category.subscriptionDetail", { day: r.day, date: shortDate(r.next) })}
                          </span>
                        </span>
                        <span className="tnum shrink-0 text-[16px]">
                          {formatMoney(r.amount)}
                        </span>
                        <Chevron />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      )}
    </>
  );
}
