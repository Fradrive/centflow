"use client";

import { ChartLine } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import ChartCard, { ChartEmpty } from "@/components/charts/ChartCard";
import { useReady } from "@/components/useReady";
import { dateInMonth, monthName, monthShort, shortDate } from "@/lib/dates";
import { num, t } from "@/lib/i18n";
import { formatMoney, formatWhole } from "@/lib/money";
import { niceMax } from "@/lib/stats";

const W = 300;
const H = 166;
const PL = 6;
const PR = 42;
const PT = 8;
const PB = 20;
const PW = W - PL - PR;
const PH = H - PT - PB;
/** Manter o dedo parado este tempo começa a escolher o dia a arrastar (como nas Bolsas do iPhone) */
const HOLD_MS = 160;
/** Mais do que isto antes do tempo acima é um deslize (carrossel ou scroll), não uma escolha */
const SLOP = 10;

type Point = [number, number];

const toPath = (pts: Point[]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/** Curva suave monótona (Fritsch–Carlson): nunca passa acima/abaixo dos valores reais */
function smooth(pts: Point[]): string {
  const n = pts.length;
  if (n < 3) return toPath(pts);
  const dx = pts.slice(1).map(([x], i) => x - pts[i][0]);
  const m = pts.slice(1).map(([, y], i) => (y - pts[i][1]) / dx[i]);
  const t = pts.map((_, i) =>
    i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2,
  );
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const h = a * a + b * b;
    if (h > 9) {
      t[i] = (3 / Math.sqrt(h)) * a * m[i];
      t[i + 1] = (3 / Math.sqrt(h)) * b * m[i];
    }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = dx[i] / 3;
    d += ` C${(x0 + h).toFixed(1)} ${(y0 + t[i] * h).toFixed(1)} ${(x1 - h).toFixed(1)} ${(y1 - t[i + 1] * h).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-[2px] w-3 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

type Props = {
  month: string;
  prevMonth: string;
  /** Gasto acumulado por dia (índice 0 = dia 1) */
  cur: number[];
  prev: number[];
  /** Último dia com dados: hoje no mês atual, o fim no passado, 0 no futuro */
  lastDay: number;
  isCurrent: boolean;
  active: boolean;
};

/**
 * Gasto acumulado ao longo do mês, com o mês anterior em cinzento por trás.
 * Tocar escolhe o dia mais próximo; manter o dedo e arrastar percorre os dias.
 * Com um dia escolhido, o topo mostra só o acumulado até esse dia (sem comparar).
 */
export default function Pace(props: Props) {
  const { month, prevMonth, cur, prev, lastDay, isCurrent, active } = props;
  const ready = useReady(active);
  const [selected, setSelected] = useState<number | null>(null);
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const gesture = useRef<{ x: number; y: number; timer: number; scrubbing: boolean; moved: boolean } | null>(null);

  const n = cur.length;
  const curName = monthName(month);
  const prevName = monthName(prevMonth);
  const curAt = lastDay > 0 ? cur[lastDay - 1] : 0;
  const prevAt = lastDay > 0 ? (prev[Math.min(lastDay, prev.length) - 1] ?? 0) : 0;
  const prevEnd = prev[Math.min(prev.length, n) - 1] ?? 0;
  const max = niceMax(Math.max(curAt, prevEnd));
  // um dia escolhido noutro mês (ou que deixou de ter dados) não fica marcado
  const day = selected !== null && selected <= lastDay ? selected : null;

  const x = (d: number) => PL + ((d - 1) / (n - 1)) * PW;
  const y = (v: number) => PT + PH - (v / max) * PH;
  const curPts = cur.slice(0, lastDay).map((v, i): Point => [x(i + 1), y(v)]);
  const prevPts = prev.slice(0, n).map((v, i): Point => [x(i + 1), y(v)]);
  const end = curPts[curPts.length - 1];
  const fill = end ? `${smooth(curPts)} L${end[0].toFixed(1)} ${y(0)} L${x(1)} ${y(0)} Z` : "";
  const diff = curAt - prevAt;

  /** Dia mais próximo do dedo (só até ao último dia com dados) */
  function dayAt(clientX: number): number {
    const box = area?.getBoundingClientRect();
    if (!box || lastDay < 1) return 1;
    const vx = ((clientX - box.left) / box.width) * W;
    return Math.min(Math.max(Math.round(((vx - PL) / PW) * (n - 1)) + 1, 1), lastDay);
  }

  // enquanto se arrasta a escolher o dia, a página e o carrossel não mexem
  useEffect(() => {
    if (!area) return;
    const block = (e: TouchEvent) => {
      if (gesture.current?.scrubbing) e.preventDefault();
    };
    area.addEventListener("touchmove", block, { passive: false });
    return () => area.removeEventListener("touchmove", block);
  }, [area]);

  function endGesture() {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse") return;
    endGesture();
    const { clientX, clientY } = e;
    const timer = window.setTimeout(() => {
      if (!gesture.current || gesture.current.moved) return;
      gesture.current.scrubbing = true;
      setSelected(dayAt(clientX));
    }, HOLD_MS);
    gesture.current = { x: clientX, y: clientY, timer, scrubbing: false, moved: false };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse") {
      setSelected(dayAt(e.clientX));
      return;
    }
    const g = gesture.current;
    if (!g) return;
    if (g.scrubbing) {
      setSelected(dayAt(e.clientX));
    } else if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > SLOP) {
      g.moved = true;
      clearTimeout(g.timer);
    }
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (e.pointerType === "mouse") {
      // clicar no mesmo dia tira a escolha
      const d = dayAt(e.clientX);
      setSelected((s) => (s === d ? null : d));
      return;
    }
    if (g && !g.scrubbing && !g.moved) {
      const d = dayAt(e.clientX);
      setSelected((s) => (s === d ? null : d));
    }
    endGesture();
  }

  const draw = (delay = 0) => ({
    transition: `stroke-dashoffset 1.1s var(--ease-out) ${delay}s`,
  });

  let headline = "";
  if (day !== null) {
    headline = t("chart.paceDay", { date: shortDate(dateInMonth(month, day)), amount: formatMoney(cur[day - 1]) });
  } else if (prevAt > 0) {
    const vars = { amount: formatMoney(Math.abs(diff)), month: prevName };
    headline =
      diff >= 0
        ? t(isCurrent ? "chart.paceAboveToDate" : "chart.paceAbove", vars)
        : t(isCurrent ? "chart.paceBelowToDate" : "chart.paceBelow", vars);
  } else {
    headline = t("chart.paceUpTo", { amount: formatMoney(curAt), day: lastDay });
  }

  let body;
  if (lastDay === 0) {
    body = <ChartEmpty text={t("chart.notStarted")} />;
  } else if (curAt === 0 && prevEnd === 0) {
    body = <ChartEmpty text={t("chart.nothingToCompare")} />;
  } else {
    body = (
      <div>
        <p className={`tnum text-[13px] transition-colors ${day !== null ? "font-semibold text-ink" : "text-ink-2"}`}>
          {headline}
        </p>
        <div
          ref={setArea}
          dir="ltr"
          className="relative mt-2 select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={endGesture}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setSelected(null);
          }}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={t("chart.paceLabel", { month: curName, amount: formatMoney(curAt), day: lastDay })}
          >
            <defs>
              <linearGradient id="pace-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.16 }} />
                <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line
                  x1={PL}
                  x2={W - PR}
                  y1={y(max * f)}
                  y2={y(max * f)}
                  strokeWidth={1}
                  style={{ stroke: f === 0 ? "var(--s3)" : "var(--s2)" }}
                />
                <text x={W - PR + 6} y={y(max * f) + 3.5} textAnchor="start" className="tnum fill-ink-3 text-[10px]">
                  {formatWhole(max * f)}
                </text>
              </g>
            ))}
            {[1, 10, 20, n].map((d) => (
              <text
                key={d}
                x={x(d)}
                y={H - 4}
                textAnchor={d === 1 ? "start" : d === n ? "end" : "middle"}
                className="tnum fill-ink-3 text-[10px]"
              >
                {d === 1 ? shortDate(dateInMonth(month, 1)) : num(d)}
              </text>
            ))}

            <path
              d={smooth(prevPts)}
              fill="none"
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={ready ? 0 : 1}
              style={{
                stroke: "var(--ink-4)",
                opacity: day !== null ? 0.45 : 1,
                transition: "stroke-dashoffset 1.1s var(--ease-out), opacity 0.25s",
              }}
            />
            <path
              d={fill}
              fill="url(#pace-fill)"
              style={{ opacity: ready ? 1 : 0, transition: "opacity 0.8s var(--ease-out) 0.35s" }}
            />
            <path
              d={smooth(curPts)}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={ready ? 0 : 1}
              style={{ stroke: "var(--accent)", ...draw(0.1) }}
            />
            {end && (
              <circle
                cx={end[0]}
                cy={end[1]}
                r={10}
                style={{ fill: "var(--accent)", opacity: ready ? 0.18 : 0, transition: "opacity 0.4s 1s" }}
              />
            )}
            {end && (
              <circle
                cx={end[0]}
                cy={end[1]}
                r={4.5}
                strokeWidth={2}
                style={{ fill: "var(--accent)", stroke: "var(--s1)", opacity: ready ? 1 : 0, transition: "opacity 0.3s 0.9s" }}
              />
            )}

            {day !== null && (
              <g pointerEvents="none">
                <line x1={x(day)} x2={x(day)} y1={PT} y2={PT + PH} strokeWidth={1.5} style={{ stroke: "var(--accent)", opacity: 0.5 }} />
                <circle cx={x(day)} cy={y(cur[day - 1])} r={12} style={{ fill: "var(--accent)", opacity: 0.18 }} />
                <circle
                  cx={x(day)}
                  cy={y(cur[day - 1])}
                  r={5.5}
                  strokeWidth={2.5}
                  style={{ fill: "var(--accent)", stroke: "var(--s1)" }}
                />
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  }

  return (
    <ChartCard
      icon={ChartLine}
      title={t("chart.pace")}
      meta={
        <span className="flex items-center gap-2.5">
          <Key color="var(--accent)" label={monthShort(month)} />
          <Key color="var(--ink-4)" label={monthShort(prevMonth)} />
        </span>
      }
    >
      {body}
    </ChartCard>
  );
}
