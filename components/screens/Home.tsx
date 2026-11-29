"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  CaretRight,
  GearSix,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import AnimatedMoney from "@/components/AnimatedMoney";
import CategoryGlyph from "@/components/CategoryGlyph";
import EntryRow from "@/components/EntryRow";
import { MoreButton } from "@/components/NavButtons";
import LargeTitle from "@/components/LargeTitle";
import MonthSummary from "@/components/MonthSummary";
import Reveal from "@/components/Reveal";
import Carousel from "@/components/charts/Carousel";
import Distribution, { type Slice } from "@/components/charts/Distribution";
import Pace from "@/components/charts/Pace";
import {
  dayLabel,
  dayOfMonth,
  daysInMonth,
  monthKey,
  monthName,
  monthTitle,
  shiftMonth,
  yearOf,
} from "@/lib/dates";
import { cumulative, sum, sumBy } from "@/lib/stats";
import type { State } from "@/lib/types";

type Props = {
  state: State;
  month: string;
  today: string;
  onPickMonth: () => void;
  onSettings: () => void;
  onAllEntries: () => void;
  onCategories: () => void;
};

/** Quantos ícones de categoria aparecem sobrepostos no bloco */
const STACK = 5;

/** Cores do gráfico circular, do maior para o menor gasto (a primeira é o verde do logo) */
const PIE = [
  "var(--pie-1, #18a48f)",
  "var(--pie-2, #8f7cf2)",
  "var(--pie-3, #c4861f)",
  "var(--pie-4, #3f8ff0)",
  "var(--pie-5, #e0628a)",
];

function BlockTitle({ children }: { children: string }) {
  return <h2 className="mb-2.5 px-1 text-[20px] font-bold">{children}</h2>;
}

export default function Home(props: Props) {
  const {
    state,
    month,
    today,
    onPickMonth,
    onSettings,
    onAllEntries,
    onCategories,
  } = props;
  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const subById = new Map(state.subcategories.map((s) => [s.id, s]));
  const list = state.entries.filter((e) => monthKey(e.date) === month);
  const total = sum(list);
  const categoryOf = (itemId: string) => itemById.get(itemId)?.categoryId;
  const byCat = sumBy(list, (e) => categoryOf(e.itemId));
  const valueOf = (id: string) => byCat.get(id) ?? 0;

  // Ritmo: até hoje no mês atual, o mês inteiro no passado
  const current = monthKey(today);
  const isCurrent = month === current;
  const prevMonth = shiftMonth(month, -1);
  const lastDay =
    month > current ? 0 : isCurrent ? dayOfMonth(today) : daysInMonth(month);
  const cur = cumulative(state.entries, month);
  const prev = cumulative(state.entries, prevMonth);
  const curAt = lastDay > 0 ? cur[lastDay - 1] : 0;
  const prevAt =
    lastDay > 0 ? (prev[Math.min(lastDay, prev.length) - 1] ?? 0) : 0;
  const delta = prevAt > 0 ? (curAt - prevAt) / prevAt : null;

  // Gráfico circular: as 5 maiores, do maior para o menor; o resto em "Outras"
  const ranked = state.categories
    .filter((c) => valueOf(c.id) > 0)
    .sort((a, b) => valueOf(b.id) - valueOf(a.id));
  const top = ranked.slice(0, 5);
  const topIds = new Set(top.map((c) => c.id));
  const slices: Slice[] = [
    ...top.map((c, i) => ({
      id: c.id,
      name: c.name,
      color: PIE[i],
      value: valueOf(c.id),
    })),
    // as restantes ficam a zero para a transição entre meses ser suave
    ...state.categories
      .filter((c) => !topIds.has(c.id))
      .map((c) => ({ id: c.id, name: c.name, color: PIE[4], value: 0 })),
    {
      id: "outras",
      name: "Outras",
      color: "var(--ink-3, #8e8e93)",
      value: total - top.reduce((s, c) => s + valueOf(c.id), 0),
    },
  ];

  // Últimas 3 transações (as mais recentes primeiro; no mesmo dia, a última registada)
  const latest = state.entries
    .map((e, order) => ({ e, order }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.order - a.order)
    .slice(0, 3)
    .map(({ e }) => e);
  const faded = latest.length === 3;

  return (
    <>
      <LargeTitle
        title={monthTitle(month)}
        subtitle={yearOf(month)}
        onTitle={onPickMonth}
        accessory={
          <button
            aria-label="Definições"
            onClick={onSettings}
            className="press -mr-1 grid h-9 w-9 place-items-center rounded-full text-accent"
          >
            <GearSix size={24} weight="regular" />
          </button>
        }
      />

      <section className="fade-up mt-8 text-center">
        <p className="text-[15px] text-ink-3">
          {isCurrent ? "Gasto este mês" : `Gasto em ${monthName(month)}`}
        </p>
        <AnimatedMoney
          cents={total}
          className="font-rounded mt-0.5 block text-[52px] font-bold leading-[1.05] tracking-[-0.02em]"
        />
        {delta !== null && (
          <p className="mt-1.5 flex items-center justify-center gap-1 text-[15px] text-ink-2">
            {Math.abs(delta) < 0.005 ? (
              `Igual a ${monthName(prevMonth)}${isCurrent ? " à mesma data" : ""}`
            ) : (
              <>
                {delta > 0 ? (
                  <ArrowUpRight
                    size={16}
                    weight="bold"
                    className="text-serious"
                  />
                ) : (
                  <ArrowDownRight
                    size={16}
                    weight="bold"
                    className="text-good"
                  />
                )}
                {Math.round(Math.abs(delta) * 100)}%{" "}
                {delta > 0 ? "acima" : "abaixo"} de {monthName(prevMonth)}
                {isCurrent ? " à mesma data" : ""}
              </>
            )}
          </p>
        )}
      </section>

      <div className="fade-up mt-8" style={{ "--i": 1 } as CSSProperties}>
        <Carousel
          slides={[
            {
              label: "Por categoria",
              render: (active) => (
                <Distribution
                  slices={slices}
                  total={total}
                  active={active}
                  emptyText={`Sem despesas em ${monthName(month)}.`}
                />
              ),
            },
            {
              label: "Ritmo do mês",
              render: (active) => (
                <Pace
                  month={month}
                  prevMonth={prevMonth}
                  cur={cur}
                  prev={prev}
                  lastDay={lastDay}
                  isCurrent={isCurrent}
                  active={active}
                />
              ),
            },
          ]}
        />
      </div>

      <Reveal className="mt-8">
        <BlockTitle>Últimas transações</BlockTitle>
        <div className="relative overflow-hidden rounded-[20px] bg-s1">
          <ul>
            <AnimatePresence initial={false}>
              {latest.length === 0 ? (
                <motion.li
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-4 py-5 text-center text-[15px] text-ink-3"
                >
                  Ainda sem registos. Toca em + para começar.
                </motion.li>
              ) : (
                latest.map((e) => {
                  const item = itemById.get(e.itemId);
                  const cat = item && catById.get(item.categoryId);
                  const sub = item?.subcategoryId
                    ? subById.get(item.subcategoryId)
                    : undefined;
                  return (
                    <EntryRow
                      key={e.id}
                      entry={e}
                      item={item}
                      category={cat}
                      detail={`${cat?.name ?? ""}${sub ? ` · ${sub.name}` : ""} · ${dayLabel(e.date, today)}`}
                      onClick={onAllEntries}
                    />
                  );
                })
              )}
            </AnimatePresence>
          </ul>
          {/* a mais antiga desvanece: há mais por baixo */}
          {faded && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[88px]"
              style={{
                background:
                  "linear-gradient(to bottom, transparent, var(--s1) 78%)",
              }}
            />
          )}
          <div
            className={`flex justify-center ${faded ? "absolute inset-x-0 bottom-3" : "pb-3"}`}
          >
            <MoreButton label="Ver tudo" onClick={onAllEntries} />
          </div>
        </div>
      </Reveal>

      <Reveal className="mt-8">
        <BlockTitle>Categorias</BlockTitle>
        <button
          onClick={onCategories}
          className="press block w-full rounded-[20px] bg-s1 p-4 text-left"
        >
          <span className="flex items-center justify-between">
            {/* ícones sobrepostos da esquerda para a direita (o da esquerda tapa o seguinte) */}
            <span className="flex [&>*+*]:-ml-2">
              {state.categories.slice(0, STACK).map((c, i) => (
                <motion.span
                  key={c.id}
                  className="relative rounded-[11.4px]"
                  style={{ zIndex: STACK - i }}
                  initial={{ opacity: 0, scale: 0.6, x: -6 }}
                  whileInView={{ opacity: 1, scale: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 24,
                    delay: 0.1 + i * 0.05,
                  }}
                >
                  <CategoryGlyph category={c} size={38} surface="var(--s1)" />
                </motion.span>
              ))}
              {state.categories.length > STACK && (
                <span className="tnum relative z-0 grid h-[38px] w-[38px] place-items-center rounded-[11.4px] bg-s2 text-[13px] font-semibold text-ink-2">
                  +{state.categories.length - STACK}
                </span>
              )}
            </span>
            <CaretRight
              size={16}
              weight="bold"
              className="shrink-0 text-ink-4"
            />
          </span>
          <span className="mt-4 block text-[17px] font-semibold">
            {state.categories.length}{" "}
            {state.categories.length === 1 ? "categoria" : "categorias"}
          </span>
        </button>
      </Reveal>

      <Reveal className="mt-8">
        <BlockTitle>{`Resumo de ${monthName(month)}`}</BlockTitle>
        <MonthSummary state={state} month={month} today={today} />
      </Reveal>
    </>
  );
}
