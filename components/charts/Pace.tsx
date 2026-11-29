"use client";

import { ChartLine } from "@phosphor-icons/react";
import { useState, type MouseEvent } from "react";
import ChartCard, { ChartEmpty } from "@/components/charts/ChartCard";
import { useReady } from "@/components/useReady";
import { monthName } from "@/lib/dates";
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

/** Gasto acumulado ao longo do mês, comparado com o mês anterior */
export default function Pace(props: Props) {
  const { month, prevMonth, cur, prev, lastDay, isCurrent, active } = props;
  const ready = useReady(active);
  const [hover, setHover] = useState<number | null>(null);

  const n = cur.length;
  const curName = monthName(month);
  const prevName = monthName(prevMonth);
  const curAt = lastDay > 0 ? cur[lastDay - 1] : 0;
  const prevAt = lastDay > 0 ? (prev[Math.min(lastDay, prev.length) - 1] ?? 0) : 0;
  const prevEnd = prev[Math.min(prev.length, n) - 1] ?? 0;
  const max = niceMax(Math.max(curAt, prevEnd));

  const x = (day: number) => PL + ((day - 1) / (n - 1)) * PW;
  const y = (v: number) => PT + PH - (v / max) * PH;
  const curPts = cur.slice(0, lastDay).map((v, i): Point => [x(i + 1), y(v)]);
  const prevPts = prev.slice(0, n).map((v, i): Point => [x(i + 1), y(v)]);
  const end = curPts[curPts.length - 1];
  const area = end
    ? `${smooth(curPts)} L${end[0].toFixed(1)} ${y(0)} L${x(1)} ${y(0)} Z`
    : "";
  const diff = curAt - prevAt;

  function pick(e: MouseEvent<SVGRectElement>) {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    const day = Math.min(Math.max(Math.round(((vx - PL) / PW) * (n - 1)) + 1, 1), n);
    setHover((h) => (e.type === "click" && h === day ? null : day));
  }

  const draw = (delay = 0) => ({
    transition: `stroke-dashoffset 1.1s var(--ease-out) ${delay}s`,
  });

  let body;
  if (lastDay === 0) {
    body = <ChartEmpty text="Este mês ainda não começou." />;
  } else if (curAt === 0 && prevEnd === 0) {
    body = <ChartEmpty text="Sem despesas para comparar." />;
  } else {
    body = (
      <div>
        <p className="text-[13px] text-ink-2">
          {prevAt > 0
            ? `${formatMoney(Math.abs(diff))} ${diff >= 0 ? "acima" : "abaixo"} de ${prevName}${
                isCurrent ? " à mesma data" : ""
              }`
            : `${formatMoney(curAt)} até dia ${lastDay}`}
        </p>
        <div className="relative mt-2">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={`${curName}: ${formatMoney(curAt)} até dia ${lastDay}. ${prevName}: ${formatMoney(prevAt)} no mesmo dia.`}
          >
            <defs>
              <linearGradient id="pace-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.16 }} />
                <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line
                  x1={PL}
                  x2={W - PR}
                  y1={y(max * t)}
                  y2={y(max * t)}
                  strokeWidth={1}
                  style={{ stroke: t === 0 ? "var(--s3)" : "var(--s2)" }}
                />
                <text
                  x={W - PR + 6}
                  y={y(max * t) + 3.5}
                  textAnchor="start"
                  className="tnum fill-ink-3 text-[10px]"
                >
                  {formatWhole(max * t)}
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
                {d === 1 ? `1 ${curName.slice(0, 3)}` : d}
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
              style={{ stroke: "var(--ink-4)", ...draw() }}
            />
            <path
              d={area}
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
                style={{
                  fill: "var(--accent)",
                  opacity: ready ? 0.18 : 0,
                  transition: "opacity 0.4s 1s",
                }}
              />
            )}
            {end && (
              <circle
                cx={end[0]}
                cy={end[1]}
                r={4.5}
                strokeWidth={2}
                style={{
                  fill: "var(--accent)",
                  stroke: "var(--s1)",
                  opacity: ready ? 1 : 0,
                  transition: "opacity 0.3s 0.9s",
                }}
              />
            )}

            {hover !== null && (
              <g pointerEvents="none">
                <line
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={PT}
                  y2={PT + PH}
                  strokeWidth={1}
                  style={{ stroke: "var(--ink-3)" }}
                />
                {prev[hover - 1] !== undefined && (
                  <circle
                    cx={x(hover)}
                    cy={y(prev[hover - 1])}
                    r={4}
                    strokeWidth={2}
                    style={{ fill: "var(--ink-4)", stroke: "var(--s1)" }}
                  />
                )}
                {hover <= lastDay && (
                  <circle
                    cx={x(hover)}
                    cy={y(cur[hover - 1])}
                    r={4.5}
                    strokeWidth={2}
                    style={{ fill: "var(--accent)", stroke: "var(--s1)" }}
                  />
                )}
              </g>
            )}

            <rect
              x={PL}
              y={0}
              width={PW}
              height={H}
              fill="transparent"
              onClick={pick}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse") pick(e);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setHover(null);
              }}
            />
          </svg>

          {hover !== null && (
            <div
              className="pointer-events-none absolute -top-1 z-10 min-w-[128px] rounded-xl bg-s3/95 px-2.5 py-2 text-[12px] shadow-[0_6px_20px_rgba(0,0,0,0.45)] backdrop-blur"
              style={{
                left: `${(x(hover) / W) * 100}%`,
                transform: `translateX(${hover > n * 0.55 ? "calc(-100% - 8px)" : "8px"})`,
              }}
            >
              <p className="mb-1 text-ink-3">Dia {hover}</p>
              {hover <= lastDay && (
                <p className="flex items-center gap-2">
                  <span className="h-[2px] w-3 rounded-full bg-accent" />
                  <span className="tnum font-semibold">{formatMoney(cur[hover - 1])}</span>
                  <span className="text-ink-3">{curName}</span>
                </p>
              )}
              {prev[hover - 1] !== undefined && (
                <p className="flex items-center gap-2">
                  <span className="h-[2px] w-3 rounded-full bg-ink-4" />
                  <span className="tnum font-semibold">{formatMoney(prev[hover - 1])}</span>
                  <span className="text-ink-3">{prevName}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <ChartCard
      icon={ChartLine}
      title="Ritmo do mês"
      meta={
        <span className="flex items-center gap-2.5">
          <Key color="var(--accent)" label={curName.slice(0, 3)} />
          <Key color="var(--ink-4)" label={prevName.slice(0, 3)} />
        </span>
      }
    >
      {body}
    </ChartCard>
  );
}
