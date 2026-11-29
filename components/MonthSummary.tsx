"use client";

import { ArrowDownRight, ArrowUpRight } from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { dayOfMonth, daysInMonth, monthKey, monthName, shiftMonth, shortDate } from "@/lib/dates";
import { formatMoney, percent } from "@/lib/money";
import { sum, sumBy } from "@/lib/stats";
import type { State } from "@/lib/types";

/** Altura das barras de cada dia */
const BAR_H = 76;

/** Brilho suave do verde do logo no canto do cartão */
const GLOW =
  "radial-gradient(140% 100% at 0% 0%, color-mix(in srgb, var(--accent) 18%, var(--s1)) 0%, var(--s1) 62%)";

type Props = {
  state: State;
  month: string;
  today: string;
};

function Row({ icon, title, detail, value }: { icon: ReactNode; title: string; detail: string; value?: string }) {
  return (
    <li className="relative flex items-center gap-3 px-4 py-3 after:absolute after:bottom-0 after:left-[60px] after:right-0 after:h-px after:bg-sep">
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
      style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, color }}
    >
      {up ? <ArrowUpRight size={18} weight="bold" /> : <ArrowDownRight size={18} weight="bold" />}
    </span>
  );
}

/** Uma barra da comparação entre meses */
function CompareBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex items-center gap-2.5 text-[12px]">
      <span className="w-[30px] shrink-0 capitalize text-ink-3">{label.slice(0, 3)}</span>
      <span className="h-[6px] flex-1 overflow-hidden rounded-r-full bg-s2">
        <motion.span
          className="block h-full rounded-r-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          whileInView={{ width: `${(value / max) * 100}%` }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 200, damping: 28, delay: 0.15 }}
        />
      </span>
      <span className="tnum w-[78px] shrink-0 text-right text-ink-2">{formatMoney(value)}</span>
    </div>
  );
}

/** Resumo do mês ao estilo do Tempo de ecrã: média por dia, gasto de cada dia, destaques e comparação */
export default function MonthSummary({ state, month, today }: Props) {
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
        Ainda sem despesas este mês.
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
  const sameDate = isCurrent ? " à mesma data" : "";

  return (
    <div className="overflow-hidden rounded-[20px]" style={{ background: GLOW }}>
      <div className="px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] text-ink-3">Média por dia</p>
            <p className="font-rounded text-[30px] font-bold leading-tight tracking-[-0.01em]">
              {formatMoney(avg)}
            </p>
          </div>
          {noSpend > 0 && (
            <span
              className="mt-1 rounded-full px-2.5 py-1 text-[12px] font-semibold text-accent"
              style={{ background: "color-mix(in srgb, var(--accent) 16%, transparent)" }}
            >
              {noSpend} {noSpend === 1 ? "dia" : "dias"} sem gastos
            </span>
          )}
        </div>

        {/* gasto de cada dia (hoje na cor cheia) e a linha da média */}
        <div className="relative mt-4" style={{ height: BAR_H }}>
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
        <div className="tnum mt-1.5 flex justify-between text-[11px] text-ink-3">
          <span>1 {monthName(month).slice(0, 3)}</span>
          <span>15</span>
          <span>{n}</span>
        </div>
      </div>

      <ul className="border-t border-sep">
        <Row
          icon={<CategoryGlyph category={biggestItem && catById.get(biggestItem.categoryId)} size={32} />}
          title="Maior despesa"
          detail={`${biggestItem?.name ?? "Item apagado"} · ${shortDate(biggest.date)}`}
          value={formatMoney(biggest.amount)}
        />
        {topCat && topValue !== undefined && (
          <Row
            icon={<CategoryGlyph category={topCat} size={32} />}
            title="Mais gasto em"
            detail={`${topCat.name} · ${percent(topValue, total)} do mês`}
            value={formatMoney(topValue)}
          />
        )}
        <li className="px-4 py-3">
          <div className="flex items-center gap-3">
            <StatusIcon up={diff > 0} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">Comparado com {prevName}</span>
              <span className="block truncate text-[13px] text-ink-3">
                {prevTotal === 0
                  ? `Sem gastos em ${prevName} para comparar`
                  : diff === 0
                    ? `Igual${sameDate}`
                    : `${diff > 0 ? "Mais" : "Menos"} ${formatMoney(Math.abs(diff))}${sameDate}`}
              </span>
            </span>
            {prevTotal > 0 && (
              <span className="tnum shrink-0 text-[15px] font-semibold">
                {diff >= 0 ? "+" : "−"}
                {Math.round((Math.abs(diff) / prevTotal) * 100)}%
              </span>
            )}
          </div>
          <div className="mt-3 space-y-2 pl-[44px]">
            <CompareBar label={monthName(month)} value={total} max={maxTotal} color="var(--accent)" />
            <CompareBar label={prevName} value={prevTotal} max={maxTotal} color="var(--ink-4)" />
          </div>
        </li>
      </ul>
    </div>
  );
}
