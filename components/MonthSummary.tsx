"use client";

import { ArrowDownRight, ArrowUpRight } from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import AnimatedMoney from "@/components/AnimatedMoney";
import CategoryGlyph from "@/components/CategoryGlyph";
import { noFlash } from "@/components/motion";
import {
  dateInMonth,
  dayOfMonth,
  daysInMonth,
  monthKey,
  monthName,
  monthShort,
  shiftMonth,
  shortDate,
} from "@/lib/dates";
import { num, t, tn } from "@/lib/i18n";
import { formatMoney, percent } from "@/lib/money";
import { sum, sumBy } from "@/lib/stats";
import type { Entry, State } from "@/lib/types";

/** Altura das barras de cada dia */
const BAR_H = 76;

/** Brilho suave do verde do logo no canto do cartão */
const GLOW =
  "radial-gradient(140% 100% at 0% 0%, color-mix(in srgb, var(--accent) 18%, var(--s1)) 0%, var(--s1) 62%)";

type Props = {
  state: State;
  month: string;
  today: string;
  /** Mostra um mês de exemplo (no tutorial, quando ainda não há despesas) */
  demo?: boolean;
};

/**
 * Mês de exemplo para o tutorial: café quase todos os dias, compras ao fim de semana,
 * transportes e um cinema, com alguns dias sem gastos; o mês anterior um pouco mais barato.
 */
function demoState(month: string): State {
  const entries: Entry[] = [];
  const add = (itemId: string, amount: number, date: string) =>
    entries.push({ id: `demo-${entries.length}`, itemId, amount, date });
  for (const [key, cheaper] of [
    [month, 1],
    [shiftMonth(month, -1), 0.85],
  ] as const) {
    for (let d = 1; d <= daysInMonth(key); d++) {
      const date = dateInMonth(key, d);
      if (d % 4 === 0) continue; // dias sem gastos
      if (d % 2 === 1) add("demo-coffee", Math.round(180 * cheaper), date);
      if (d % 7 === 6) add("demo-groceries", Math.round((3240 + (d % 3) * 450) * cheaper), date);
      if (d % 5 === 2) add("demo-transit", 690, date);
      if (d === 14) add("demo-cinema", Math.round(950 * cheaper), date);
    }
  }
  return {
    categories: [
      { id: "demo-food", name: t("seed.food"), kind: "expense", icon: "food", color: "orange" },
      { id: "demo-transport", name: t("seed.transport"), kind: "expense", icon: "bus", color: "blue" },
      { id: "demo-leisure", name: t("seed.leisure"), kind: "expense", icon: "movie", color: "purple" },
    ],
    subcategories: [],
    items: [
      { id: "demo-groceries", name: t("seed.groceries"), categoryId: "demo-food" },
      { id: "demo-coffee", name: t("seed.coffee"), categoryId: "demo-food" },
      { id: "demo-transit", name: t("seed.transit"), categoryId: "demo-transport" },
      { id: "demo-cinema", name: t("seed.cinema"), categoryId: "demo-leisure" },
    ],
    entries,
    recurring: [],
    settings: { currency: "EUR", theme: "dark", language: "en-GB" },
  };
}

function Row({ icon, title, detail, value }: { icon: ReactNode; title: string; detail: string; value?: string }) {
  return (
    <li className="relative flex items-center gap-3 px-4 py-3 after:absolute after:bottom-0 after:start-[60px] after:end-0 after:h-px after:bg-sep">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{title}</span>
        <span className="block truncate text-[13px] text-ink-3">{detail}</span>
      </span>
      {value && <span className="tnum shrink-0 text-[15px] font-semibold">{value}</span>}
    </li>
  );
}

/** Ícone de subida/descida no mesmo formato dos ícones de categoria */
function StatusIcon({ up }: { up: boolean }) {
  const color = up ? "var(--serious)" : "var(--good)";
  return (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-[9.6px]"
      style={{
        background: `color-mix(in srgb, ${color} var(--icon-fill, 18%), transparent)`,
        color: `color-mix(in oklab, ${color}, white var(--icon-glyph, 0%))`,
      }}
    >
      {up ? <ArrowUpRight size={18} weight="bold" /> : <ArrowDownRight size={18} weight="bold" />}
    </span>
  );
}

/** Uma barra da comparação entre meses */
function CompareBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex items-center gap-2.5 text-[12px]">
      <span className="w-[34px] shrink-0 truncate capitalize text-ink-3">{label}</span>
      <span className="h-[6px] flex-1 overflow-hidden rounded-e-full bg-s2">
        <motion.span
          {...noFlash}
          className="block h-full rounded-e-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          whileInView={{ width: `${(value / max) * 100}%` }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 200, damping: 28, delay: 0.15 }}
        />
      </span>
      <span className="tnum w-[78px] shrink-0 text-end text-ink-2">{formatMoney(value)}</span>
    </div>
  );
}

/** Resumo do mês ao estilo do Tempo de ecrã: média por dia, gasto de cada dia, destaques e comparação */
export default function MonthSummary({ state: saved, month, today: now, demo = false }: Props) {
  // no exemplo, o mês conta como completo
  const state = demo ? demoState(month) : saved;
  const today = demo ? dateInMonth(month, daysInMonth(month)) : now;
  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const categoryOf = (itemId: string) => itemById.get(itemId)?.categoryId;
  const current = monthKey(today);
  const isCurrent = month === current;
  const n = daysInMonth(month);
  const lastDay = month > current ? 0 : isCurrent ? dayOfMonth(today) : n;
  const prevMonth = shiftMonth(month, -1);
  const prevName = monthName(prevMonth);
  const list = state.entries.filter((e) => monthKey(e.date) === month);
  const total = sum(list);

  if (total === 0) {
    return (
      <p className="rounded-[20px] bg-s1 px-4 py-5 text-center text-[15px] text-ink-3">
        {t("summary.empty")}
      </p>
    );
  }

  const perDay = Array.from({ length: n }, (_, i) => sum(list.filter((e) => dayOfMonth(e.date) === i + 1)));
  const elapsed = Math.max(lastDay, 1);
  const avg = Math.round(total / elapsed);
  const maxDay = Math.max(...perDay, 1);
  const noSpend = perDay.slice(0, lastDay).filter((v) => v === 0).length;

  const byCat = sumBy(list, (e) => categoryOf(e.itemId));
  const [topId, topValue] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  const topCat = topId ? catById.get(topId) : undefined;
  const biggest = list.reduce((max, e) => (e.amount > max.amount ? e : max), list[0]);
  const biggestItem = itemById.get(biggest.itemId);

  // comparação com o mês anterior: no mês atual, até à mesma data
  const prevTotal = sum(
    state.entries.filter(
      (e) => monthKey(e.date) === prevMonth && (!isCurrent || dayOfMonth(e.date) <= lastDay),
    ),
  );
  const diff = total - prevTotal;
  const maxTotal = Math.max(total, prevTotal, 1);

  return (
    <div className="overflow-hidden rounded-[20px]" style={{ background: GLOW }}>
      <div className="px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[13px] text-ink-3">
              {t("summary.dailyAverage")}
              {demo && (
                <span className="rounded-full bg-fill px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-2">
                  {t("summary.example")}
                </span>
              )}
            </p>
            <p className="font-rounded text-[30px] font-bold leading-tight tracking-[-0.01em]">
              <AnimatedMoney cents={avg} firstDuration={3.15} />
            </p>
          </div>
          {noSpend > 0 && (
            <span
              className="mt-1 rounded-full px-2.5 py-1 text-[12px] font-semibold text-accent"
              style={{ background: "color-mix(in srgb, var(--accent) 16%, transparent)" }}
            >
              {tn("summary.noSpendDays", noSpend)}
            </span>
          )}
        </div>

        {/* gasto de cada dia (hoje na cor cheia) e a linha da média */}
        <div dir="ltr" className="relative mt-4" style={{ height: BAR_H }}>
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-[color-mix(in_srgb,var(--ink-3)_45%,transparent)]"
            style={{ bottom: (avg / maxDay) * BAR_H }}
          />
          <div className="flex h-full items-end gap-[3px]">
            {perDay.map((v, i) => {
              const day = i + 1;
              const future = day > lastDay;
              const height = future || v === 0 ? 3 : Math.max(4, (v / maxDay) * BAR_H);
              const color = future
                ? "var(--s2)"
                : v === 0
                  ? "var(--s3)"
                  : isCurrent && day === lastDay
                    ? "var(--accent)"
                    : "color-mix(in srgb, var(--accent) 55%, transparent)";
              return (
                <motion.span
                  key={day}
                  {...noFlash}
                  className="block flex-1 rounded-t-[3px]"
                  style={{ background: color }}
                  initial={{ height: 0 }}
                  whileInView={{ height }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 260, damping: 28, delay: i * 0.012 }}
                />
              );
            })}
          </div>
        </div>
        <div dir="ltr" className="tnum mt-1.5 flex justify-between text-[11px] text-ink-3">
          <span>{shortDate(dateInMonth(month, 1))}</span>
          <span>{num(15)}</span>
          <span>{num(n)}</span>
        </div>
      </div>

      <ul className="border-t border-sep">
        <Row
          icon={<CategoryGlyph category={biggestItem && catById.get(biggestItem.categoryId)} size={32} />}
          title={t("summary.largest")}
          detail={`${biggestItem?.name ?? t("common.deletedItem")} · ${shortDate(biggest.date)}`}
          value={formatMoney(biggest.amount)}
        />
        {topCat && topValue !== undefined && (
          <Row
            icon={<CategoryGlyph category={topCat} size={32} />}
            title={t("summary.top")}
            detail={t("summary.topDetail", { name: topCat.name, pct: percent(topValue, total) })}
            value={formatMoney(topValue)}
          />
        )}
        <li className="px-4 py-3">
          <div className="flex items-center gap-3">
            <StatusIcon up={diff > 0} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{t("summary.compared", { month: prevName })}</span>
              <span className="block truncate text-[13px] text-ink-3">
                {prevTotal === 0
                  ? t("summary.noPrevious", { month: prevName })
                  : diff === 0
                    ? t(isCurrent ? "summary.sameToDate" : "summary.same")
                    : t(
                        diff > 0
                          ? isCurrent
                            ? "summary.moreToDate"
                            : "summary.more"
                          : isCurrent
                            ? "summary.lessToDate"
                            : "summary.less",
                        { amount: formatMoney(Math.abs(diff)) },
                      )}
              </span>
            </span>
            {prevTotal > 0 && (
              <span dir="ltr" className="tnum shrink-0 text-[15px] font-semibold">
                {diff >= 0 ? "+" : "−"}
                {percent(Math.abs(diff), prevTotal)}
              </span>
            )}
          </div>
          <div className="mt-3 space-y-2 ps-[44px]">
            <CompareBar label={monthShort(month)} value={total} max={maxTotal} color="var(--accent)" />
            <CompareBar label={monthShort(prevMonth)} value={prevTotal} max={maxTotal} color="var(--ink-4)" />
          </div>
        </li>
      </ul>
    </div>
  );
}
