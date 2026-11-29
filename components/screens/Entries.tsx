"use client";

import { Receipt } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import EntryRow from "@/components/EntryRow";
import LargeTitle from "@/components/LargeTitle";
import { collapse } from "@/components/motion";
import Reveal from "@/components/Reveal";
import { dayLabel, monthKey, monthName, monthTitle, yearOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { sum } from "@/lib/stats";
import type { Entry, State } from "@/lib/types";

type Props = {
  state: State;
  month: string;
  today: string;
  onPickMonth: () => void;
  onOpen: (entryId: string) => void;
};

type Group = { date: string; entries: Entry[] };

/** Lista do mês agrupada por dia, como os movimentos da Carteira do iPhone */
export default function Entries({
  state,
  month,
  today,
  onPickMonth,
  onOpen,
}: Props) {
  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const subById = new Map(state.subcategories.map((s) => [s.id, s]));

  // mais recentes primeiro; no mesmo dia, o último registado primeiro
  const list = state.entries
    .map((e, order) => ({ e, order }))
    .filter(({ e }) => monthKey(e.date) === month)
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.order - a.order)
    .map(({ e }) => e);
  const groups = list.reduce<Group[]>((acc, e) => {
    const last = acc[acc.length - 1];
    return last && last.date === e.date
      ? [...acc.slice(0, -1), { ...last, entries: [...last.entries, e] }]
      : [...acc, { date: e.date, entries: [e] }];
  }, []);

  return (
    <>
      <LargeTitle
        title={monthTitle(month)}
        subtitle={`Registos · ${yearOf(month)}`}
        onTitle={onPickMonth}
      />

      <p className="fade-up mt-2 text-[15px] text-ink-2">
        {list.length} {list.length === 1 ? "registo" : "registos"} ·{" "}
        <span className="tnum">{formatMoney(sum(list))}</span>
      </p>

      {groups.length === 0 ? (
        <div className="fade-up mt-16 flex flex-col items-center text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-s1 text-ink-3">
            <Receipt size={30} />
          </span>
          <p className="mt-4 text-[17px] font-semibold">
            Sem registos em {monthName(month)}
          </p>
          <p className="mt-1 text-[15px] text-ink-3">
            Toca em + para registar uma despesa.
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <AnimatePresence initial={false}>
            {groups.map((g, gi) => (
              <motion.div
                key={g.date}
                {...collapse}
                className={`overflow-hidden ${gi ? "pt-8" : ""}`}
              >
                <Reveal>
                  <div className="mb-1.5 flex items-baseline justify-between px-4 text-[13px] text-ink-3">
                    <h2 className="uppercase tracking-[0.04em]">
                      {dayLabel(g.date, today)}
                    </h2>
                    <span className="tnum">{formatMoney(sum(g.entries))}</span>
                  </div>
                  <ul className="overflow-hidden rounded-[20px] bg-s1">
                    <AnimatePresence initial={false}>
                      {g.entries.map((e) => {
                        const item = itemById.get(e.itemId);
                        return (
                          <EntryRow
                            key={e.id}
                            entry={e}
                            item={item}
                            category={item && catById.get(item.categoryId)}
                            sub={
                              item?.subcategoryId
                                ? subById.get(item.subcategoryId)
                                : undefined
                            }
                            onClick={() => onOpen(e.id)}
                          />
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </Reveal>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
