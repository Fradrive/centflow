"use client";

import { ChartDonut } from "@phosphor-icons/react";
import { useState } from "react";
import ChartCard, { ChartEmpty } from "@/components/charts/ChartCard";
import AnimatedMoney from "@/components/AnimatedMoney";
import { useReady } from "@/components/useReady";
import { list, t } from "@/lib/i18n";
import { formatMoney, percent } from "@/lib/money";

export type Slice = {
  id: string;
  name: string;
  color: string;
  value: number;
};

const SIZE = 140;
const R = 58;
const STROKE = 15;
const C = 2 * Math.PI * R;
/** Intervalo entre fatias, na cor do cartão */
const GAP = 3;

type Props = {
  /** Sempre as mesmas fatias pela ordem da paleta (as vazias têm valor 0), para a transição ser suave */
  slices: Slice[];
  total: number;
  active: boolean;
  emptyText: string;
};

export default function Distribution({ slices, total, active, emptyText }: Props) {
  const ready = useReady(active);
  const [selected, setSelected] = useState<string | null>(null);
  const shown = slices.filter((s) => s.value > 0);
  const sel = shown.find((s) => s.id === selected);
  const toggle = (id: string) => setSelected((cur) => (cur === id ? null : id));

  const arcs = slices.reduce<{ slice: Slice; from: number; len: number }[]>(
    (acc, slice) => {
      const last = acc[acc.length - 1];
      const from = last ? last.from + last.len : 0;
      const len = total > 0 ? (slice.value / total) * C : 0;
      return [...acc, { slice, from, len }];
    },
    [],
  );

  return (
    <ChartCard icon={ChartDonut} title={t("chart.byCategory")}>
      {total <= 0 ? (
        <ChartEmpty text={emptyText} />
      ) : (
        <div className="flex h-full items-center gap-4">
          <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              width={SIZE}
              height={SIZE}
              className="-rotate-90"
              role="img"
              aria-label={t("chart.share", { list: list(shown.map((s) => `${s.name} ${formatMoney(s.value)}`)) })}
            >
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                fill="none"
                strokeWidth={STROKE}
                style={{ stroke: "var(--s2)" }}
              />
              {arcs.map(({ slice, from, len }) => {
                const draw = ready ? Math.max(len - GAP, 0) : 0;
                return (
                  <circle
                    key={slice.id}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    strokeWidth={sel?.id === slice.id ? STROKE + 5 : STROKE}
                    strokeDasharray={`${draw} ${C}`}
                    strokeDashoffset={-(from + GAP / 2)}
                    onClick={() => slice.value > 0 && toggle(slice.id)}
                    className="cursor-pointer"
                    style={{
                      stroke: slice.color,
                      opacity: sel && sel.id !== slice.id ? 0.25 : 1,
                      transition:
                        "stroke-dasharray 0.9s var(--ease-out), stroke-dashoffset 0.9s var(--ease-out), stroke-width 0.3s var(--ease-out), stroke 0.4s, opacity 0.25s",
                    }}
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="max-w-[86px] truncate text-[12px] text-ink-3">
                {sel ? sel.name : t("chart.total")}
              </span>
              <span className="tnum text-[17px] font-semibold tracking-[-0.01em]">
                {sel ? formatMoney(sel.value) : <AnimatedMoney cents={total} firstDuration={3.15} />}
              </span>
            </div>
          </div>

          <ul className="min-w-0 flex-1">
            {shown.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => toggle(s.id)}
                  className="flex w-full items-center gap-2 py-[5px] text-start transition-opacity duration-200"
                  style={{ opacity: sel && sel.id !== s.id ? 0.4 : 1 }}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ background: s.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-2">
                    {s.name}
                  </span>
                  <span className="tnum text-[13px] font-medium">
                    {percent(s.value, total)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
