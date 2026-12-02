"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import CalendarPicker from "@/components/CalendarPicker";
import { Chevron } from "@/components/NavButtons";
import Sheet from "@/components/Sheet";
import { fade } from "@/components/motion";
import { monthTitle, shortDate } from "@/lib/dates";
import { playSound } from "@/lib/feedback";
import { defaultRange, filterEntries, NO_FILTERS, activeCount, type EntryFilters, type Period } from "@/lib/filters";
import { t, tn } from "@/lib/i18n";
import type { State } from "@/lib/types";

type Props = {
  state: State;
  filters: EntryFilters;
  month: string;
  today: string;
  query: string;
  onChange: (filters: EntryFilters) => void;
  onClose: () => void;
};

/** Botão redondo de escolha; o escolhido fica na cor da app */
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      aria-pressed={on}
      className={`press h-9 shrink-0 rounded-full px-3.5 text-[15px] transition-colors ${
        on ? "bg-accent font-semibold text-on-accent" : "bg-fill"
      }`}
    >
      {children}
    </button>
  );
}

/** Escolha entre poucas opções lado a lado, como o "Tema" das Definições */
function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (id: T) => void }) {
  return (
    <div className="grid rounded-[10px] bg-fill p-[2px]" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => {
            playSound("tap");
            onChange(o.id);
          }}
          aria-pressed={value === o.id}
          className={`h-8 rounded-[8px] text-[14px] font-medium transition-colors ${
            value === o.id ? "bg-s3 shadow-[0_3px_8px_rgba(0,0,0,0.12)]" : ""
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 px-1 text-[13px] uppercase tracking-[0.04em] text-ink-3">{title}</h3>
      {children}
    </section>
  );
}

/** Filtros dos Registos: mudam a lista logo; o botão de baixo diz quantos ficam e fecha */
export default function FilterSheet({ state, filters: f, month, today, query, onChange, onClose }: Props) {
  // no intervalo: qual das datas está a ser escolhida no calendário
  const [editing, setEditing] = useState<"from" | "to" | null>(null);
  const set = (patch: Partial<EntryFilters>) => onChange({ ...f, ...patch });
  const count = filterEntries(state, f, { month, today, query }).length;
  const subs = state.subcategories.filter((s) => s.categoryId === f.categoryId);

  const periods: { id: Period; label: string }[] = [
    { id: "month", label: monthTitle(month) },
    { id: "3m", label: t("filters.last3") },
    { id: "year", label: t("filters.thisYear") },
    { id: "all", label: t("filters.allTime") },
    { id: "range", label: t("filters.range") },
  ];

  function pickPeriod(period: Period) {
    if (period === "range" && f.period !== "range") set({ period, ...defaultRange(month, today) });
    else set({ period });
    setEditing(null);
  }

  return (
    <Sheet label={t("filters.title")} onClose={onClose} detents>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="relative flex h-8 items-center justify-center">
          <h2 className="text-[17px] font-semibold">{t("filters.title")}</h2>
          <button
            onClick={() => {
              playSound("tap");
              onChange(NO_FILTERS);
              setEditing(null);
            }}
            disabled={activeCount(f) === 0}
            className="absolute start-0 px-1 py-1 text-[17px] text-accent disabled:opacity-35"
          >
            {t("filters.clear")}
          </button>
        </div>

        <Section title={t("filters.period")}>
          <div className="flex flex-wrap gap-2">
            {periods.map((p) => (
              <Chip key={p.id} on={f.period === p.id} onClick={() => pickPeriod(p.id)}>
                {p.label}
              </Chip>
            ))}
          </div>
          {f.period === "range" && f.from && f.to && (
            <div className="mt-3 overflow-hidden rounded-[14px] bg-s2">
              {(["from", "to"] as const).map((side) => (
                <button
                  key={side}
                  onClick={() => setEditing(editing === side ? null : side)}
                  className="relative flex w-full items-center gap-3 px-4 py-3 text-start after:absolute after:bottom-0 after:start-4 after:end-0 after:h-px after:bg-sep last:after:hidden"
                >
                  <span className="min-w-0 flex-1 text-[17px]">{t(side === "from" ? "filters.from" : "filters.to")}</span>
                  <span className={`text-[17px] ${editing === side ? "text-accent" : "text-ink-3"}`}>{shortDate(f[side]!)}</span>
                  <Chevron />
                </button>
              ))}
              <AnimatePresence initial={false}>
                {editing && (
                  <motion.div key={editing} {...fade(8, 0.2)} className="px-2 pb-3">
                    <CalendarPicker
                      value={f[editing]!}
                      today={today}
                      min={editing === "to" ? f.from : undefined}
                      max={editing === "from" ? f.to : undefined}
                      onChange={(date) => {
                        set({ [editing]: date });
                        setEditing(null);
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </Section>

        <Section title={t("filters.category")}>
          <div className="flex flex-wrap gap-2">
            <Chip on={!f.categoryId} onClick={() => set({ categoryId: undefined, subcategoryId: undefined })}>
              {t("filters.all")}
            </Chip>
            {state.categories.map((c) => (
              <Chip key={c.id} on={f.categoryId === c.id} onClick={() => set({ categoryId: c.id, subcategoryId: undefined })}>
                {c.name}
              </Chip>
            ))}
          </div>
        </Section>

        {subs.length > 0 && (
          <Section title={t("filters.subcategory")}>
            <div className="flex flex-wrap gap-2">
              <Chip on={!f.subcategoryId} onClick={() => set({ subcategoryId: undefined })}>
                {t("filters.all")}
              </Chip>
              {subs.map((s) => (
                <Chip key={s.id} on={f.subcategoryId === s.id} onClick={() => set({ subcategoryId: s.id })}>
                  {s.name}
                </Chip>
              ))}
            </div>
          </Section>
        )}

        <Section title={t("filters.type")}>
          <Segmented
            value={f.kind}
            onChange={(kind) => set({ kind })}
            options={[
              { id: "all", label: t("filters.all") },
              { id: "subscriptions", label: t("filters.subscriptions") },
              { id: "oneoff", label: t("filters.oneOff") },
            ]}
          />
        </Section>

        <Section title={t("filters.sort")}>
          <Segmented
            value={f.sort}
            onChange={(sort) => set({ sort })}
            options={[
              { id: "date", label: t("filters.byDate") },
              { id: "amount", label: t("filters.byAmount") },
            ]}
          />
        </Section>

        <button
          onClick={onClose}
          className="press mt-8 h-[52px] w-full rounded-full bg-accent text-[17px] font-semibold text-on-accent"
        >
          {tn("filters.show", count)}
        </button>
      </div>
    </Sheet>
  );
}
