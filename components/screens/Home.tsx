"use client";

import { ArrowDownRight, ArrowUpRight } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { createElement, type CSSProperties } from "react";
import AnimatedMoney from "@/components/AnimatedMoney";
import EntryRow from "@/components/EntryRow";
import Greeting from "@/components/Greeting";
import { iconFor } from "@/components/icons";
import LargeTitle from "@/components/LargeTitle";
import MonthSummary from "@/components/MonthSummary";
import { Chevron, GearButton, MoreButton } from "@/components/NavButtons";
import Reveal from "@/components/Reveal";
import Carousel from "@/components/charts/Carousel";
import Distribution, { type Slice } from "@/components/charts/Distribution";
import Pace from "@/components/charts/Pace";
import { noFlash } from "@/components/motion";
import { dayLabel, dayOfMonth, daysInMonth, monthKey, monthName, monthTitle, shiftMonth, yearLabel } from "@/lib/dates";
import { t, tn } from "@/lib/i18n";
import { percent } from "@/lib/money";
import { LIGHT_COLORS, colorOf } from "@/lib/palette";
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

/** Quantas categorias aparecem no bloco (as restantes ficam em "+N") */
const JEWELS = 6;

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
  const { state, month, today, onPickMonth, onSettings, onAllEntries, onCategories } = props;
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
  const prevName = monthName(prevMonth);
  const lastDay = month > current ? 0 : isCurrent ? dayOfMonth(today) : daysInMonth(month);
  const cur = cumulative(state.entries, month);
  const prev = cumulative(state.entries, prevMonth);
  const curAt = lastDay > 0 ? cur[lastDay - 1] : 0;
  const prevAt = lastDay > 0 ? (prev[Math.min(lastDay, prev.length) - 1] ?? 0) : 0;
  const delta = prevAt > 0 ? (curAt - prevAt) / prevAt : null;

  // Gráfico circular: as 5 maiores, do maior para o menor; o resto em "Outras"
  const ranked = state.categories
    .filter((c) => valueOf(c.id) > 0)
    .sort((a, b) => valueOf(b.id) - valueOf(a.id));
  const top = ranked.slice(0, 5);
  const glowA = colorOf(ranked[0] ?? state.categories[0]);
  const glowB = colorOf(ranked[1] ?? state.categories[1] ?? state.categories[0]);
  const topIds = new Set(top.map((c) => c.id));
  const slices: Slice[] = [
    ...top.map((c, i) => ({ id: c.id, name: c.name, color: PIE[i], value: valueOf(c.id) })),
    // as restantes ficam a zero para a transição entre meses ser suave
    ...state.categories
      .filter((c) => !topIds.has(c.id))
      .map((c) => ({ id: c.id, name: c.name, color: PIE[4], value: 0 })),
    {
      id: "outras",
      name: t("chart.other"),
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

  let deltaText = "";
  if (delta !== null) {
    const pct = percent(Math.abs(delta), 1);
    deltaText =
      Math.abs(delta) < 0.005
        ? t(isCurrent ? "home.sameAsToDate" : "home.sameAs", { month: prevName })
        : delta > 0
          ? t(isCurrent ? "home.aboveToDate" : "home.above", { pct, month: prevName })
          : t(isCurrent ? "home.belowToDate" : "home.below", { pct, month: prevName });
  }

  return (
    <>
      <LargeTitle
        title={monthTitle(month)}
        subtitle={yearLabel(month)}
        eyebrow={<Greeting name={state.settings.name} />}
        onTitle={onPickMonth}
        accessory={<GearButton onClick={onSettings} />}
      />

      <section className="fade-up mt-8 text-center">
        <p className="text-[15px] text-ink-3">
          {isCurrent ? t("home.spentThisMonth") : t("home.spentIn", { month: monthName(month) })}
        </p>
        <AnimatedMoney
          cents={total}
          className="font-rounded mt-0.5 block text-[52px] font-bold leading-[1.05] tracking-[-0.02em]"
        />
        {delta !== null && (
          <p className="mt-1.5 flex items-center justify-center gap-1 text-[15px] text-ink-2">
            {Math.abs(delta) >= 0.005 &&
              (delta > 0 ? (
                <ArrowUpRight size={16} weight="bold" className="text-serious" />
              ) : (
                <ArrowDownRight size={16} weight="bold" className="text-good" />
              ))}
            {deltaText}
          </p>
        )}
      </section>

      <div className="fade-up mt-8" style={{ "--i": 1 } as CSSProperties}>
        <Carousel
          slides={[
            {
              label: t("chart.byCategory"),
              render: (active) => (
                <Distribution
                  slices={slices}
                  total={total}
                  active={active}
                  emptyText={t("chart.noExpensesIn", { month: monthName(month) })}
                />
              ),
            },
            {
              label: t("chart.pace"),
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
        <BlockTitle>{t("home.recent")}</BlockTitle>
        <div className="relative overflow-hidden rounded-[20px] bg-s1">
          <ul>
            <AnimatePresence initial={false}>
              {latest.length === 0 ? (
                <motion.li
                  key="empty"
                  {...noFlash}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-4 py-5 text-center text-[15px] text-ink-3"
                >
                  {t("home.empty")}
                </motion.li>
              ) : (
                latest.map((e) => {
                  const item = itemById.get(e.itemId);
                  const cat = item && catById.get(item.categoryId);
                  const sub = item?.subcategoryId ? subById.get(item.subcategoryId) : undefined;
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
              style={{ background: "linear-gradient(to bottom, transparent, var(--s1) 78%)" }}
            />
          )}
          <div className={`flex justify-center ${faded ? "absolute inset-x-0 bottom-3" : "pb-3"}`}>
            <MoreButton label={t("common.seeAll")} onClick={onAllEntries} />
          </div>
        </div>
      </Reveal>

      <Reveal className="mt-8">
        <BlockTitle>{t("home.categories")}</BlockTitle>
        {/* as cores das categorias com mais gasto acendem o cartão; cada categoria é uma "joia" */}
        <button
          onClick={onCategories}
          className="press block w-full overflow-hidden rounded-[20px] p-4 text-start"
          style={{
            background: `radial-gradient(85% 130% at 100% 100%, color-mix(in srgb, ${glowB} 16%, transparent), transparent 70%), radial-gradient(120% 150% at 0% 0%, color-mix(in srgb, ${glowA} 24%, transparent), transparent 62%), var(--s1)`,
          }}
        >
          <span className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              {state.categories.slice(0, JEWELS).map((c, i) => (
                <motion.span
                  key={c.id}
                  {...noFlash}
                  className="jewel"
                  style={{ "--c": colorOf(c) } as CSSProperties}
                  data-light={LIGHT_COLORS.has(c.color ?? "") || undefined}
                  initial={{ opacity: 0, scale: 0.5, y: 6 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 420, damping: 22, delay: 0.08 + i * 0.05 }}
                >
                  {createElement(iconFor(c.icon), { size: 18, weight: "fill" })}
                </motion.span>
              ))}
              {state.categories.length > JEWELS && (
                <span className="tnum grid h-9 min-w-9 place-items-center rounded-[10.8px] bg-fill px-2 text-[13px] font-semibold text-ink-2">
                  +{state.categories.length - JEWELS}
                </span>
              )}
            </span>
            <Chevron size={16} />
          </span>
          <span className="mt-4 flex items-baseline justify-between gap-3">
            <span className="text-[17px] font-semibold">{tn("home.categoryCount", state.categories.length)}</span>
            <span className="text-[15px] text-ink-3">{tn("manage.items", state.items.length)}</span>
          </span>
        </button>
      </Reveal>

      <Reveal className="mt-8">
        <BlockTitle>{t("home.summary", { month: monthName(month), Month: monthTitle(month) })}</BlockTitle>
        <MonthSummary state={state} month={month} today={today} />
      </Reveal>
    </>
  );
}
