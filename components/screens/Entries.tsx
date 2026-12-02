"use client";

import { MagnifyingGlass, Receipt, SlidersHorizontal, X, XCircle } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import EntryRow from "@/components/EntryRow";
import LargeTitle from "@/components/LargeTitle";
import { GearButton } from "@/components/NavButtons";
import { collapse } from "@/components/motion";
import Reveal from "@/components/Reveal";
import { dayLabel, monthName, monthTitle, shortDate, yearLabel } from "@/lib/dates";
import { playSound } from "@/lib/feedback";
import { activeCount, filterEntries, type EntryFilters } from "@/lib/filters";
import { t, tn } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { sum } from "@/lib/stats";
import type { Entry, State } from "@/lib/types";

type Props = {
  state: State;
  month: string;
  today: string;
  /** Pesquisa e filtros (guardados na app, para a folha dos filtros contar o que fica) */
  query: string;
  filters: EntryFilters;
  onQuery: (query: string) => void;
  onFilters: (filters: EntryFilters) => void;
  onOpenFilters: () => void;
  onPickMonth: () => void;
  onSettings: () => void;
  onOpen: (entryId: string) => void;
  /** Apagar com o botão que aparece ao deslizar a linha */
  onDelete: (entryId: string) => void;
};

type Group = { key: string; date?: string; entries: Entry[] };
type FilterChip = { key: string; label: string; clear: Partial<EntryFilters> };

/** Lista do mês agrupada por dia, como os movimentos da Carteira do iPhone */
export default function Entries(p: Props) {
  const { state, month, today, query, filters: f } = p;
  // a linha com o "Apagar" à mostra (só uma; ao mudar de mês fecha)
  const [swiped, setSwiped] = useState<{ id: string; month: string } | null>(null);
  const openId = swiped?.month === month ? swiped.id : null;

  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));
  const subById = new Map(state.subcategories.map((s) => [s.id, s]));
  const filtering = Boolean(query.trim()) || activeCount(f) > 0;
  const byAmount = f.sort === "amount";

  const list = filterEntries(state, f, { month, today, query });
  // por valor: uma só lista, com o dia de cada registo na linha
  const groups = byAmount
    ? list.length
      ? [{ key: "amount", entries: list }]
      : []
    : list.reduce<Group[]>((acc, e) => {
        const last = acc[acc.length - 1];
        return last && last.date === e.date
          ? [...acc.slice(0, -1), { ...last, entries: [...last.entries, e] }]
          : [...acc, { key: e.date, date: e.date, entries: [e] }];
      }, []);

  // filtros ligados, cada um com um "x" para o tirar
  const category = f.categoryId ? catById.get(f.categoryId) : undefined;
  const sub = category && f.subcategoryId ? subById.get(f.subcategoryId) : undefined;
  const candidates: (FilterChip | false | "" | undefined)[] = [
    f.period === "3m" && { key: "period", label: t("filters.last3"), clear: { period: "month" as const } },
    f.period === "year" && { key: "period", label: t("filters.thisYear"), clear: { period: "month" as const } },
    f.period === "all" && { key: "period", label: t("filters.allTime"), clear: { period: "month" as const } },
    f.period === "range" &&
      f.from &&
      f.to && { key: "period", label: `${shortDate(f.from)} – ${shortDate(f.to)}`, clear: { period: "month" as const } },
    category && { key: "category", label: category.name, clear: { categoryId: undefined, subcategoryId: undefined } },
    sub && { key: "sub", label: sub.name, clear: { subcategoryId: undefined } },
    f.kind === "subscriptions" && { key: "kind", label: t("filters.subscriptions"), clear: { kind: "all" as const } },
    f.kind === "oneoff" && { key: "kind", label: t("filters.oneOff"), clear: { kind: "all" as const } },
    byAmount && { key: "sort", label: t("filters.highest"), clear: { sort: "date" as const } },
  ];
  const chips = candidates.filter((c): c is FilterChip => Boolean(c));

  return (
    <>
      <LargeTitle
        title={monthTitle(month)}
        subtitle={t("entries.subtitle", { year: yearLabel(month) })}
        onTitle={p.onPickMonth}
        accessory={<GearButton onClick={p.onSettings} />}
      />

      <div className="fade-up mt-3 flex gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[12px] bg-fill px-3 text-ink-3">
          <MagnifyingGlass size={18} weight="bold" />
          <input
            type="search"
            value={query}
            onChange={(e) => p.onQuery(e.target.value)}
            placeholder={t("common.search")}
            aria-label={t("common.search")}
            enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button aria-label={t("common.cancel")} onClick={() => p.onQuery("")} className="grid h-6 w-6 place-items-center">
              <XCircle size={18} weight="fill" />
            </button>
          )}
        </label>
        {/* filtros: na cor da app quando há algum ligado */}
        <button
          aria-label={t("filters.open")}
          onClick={() => {
            playSound("tap");
            p.onOpenFilters();
          }}
          className={`press grid h-10 w-10 shrink-0 place-items-center rounded-[12px] transition-colors ${
            chips.length ? "bg-accent text-on-accent" : "bg-fill text-ink-2"
          }`}
        >
          <SlidersHorizontal size={20} weight="bold" />
        </button>
      </div>

      {chips.length > 0 && (
        <div className="fade-up -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {chips.map((c) => (
            <button
              key={c.key}
              onClick={() => {
                playSound("tap");
                p.onFilters({ ...f, ...c.clear });
              }}
              className="press flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-accent/15 pe-2.5 ps-3.5 text-[14px] font-medium text-accent"
            >
              {c.label}
              <X size={13} weight="bold" />
            </button>
          ))}
        </div>
      )}

      <p className="fade-up mt-3 text-[15px] text-ink-2">
        {tn("entries.count", list.length)} · <span className="tnum">{formatMoney(sum(list))}</span>
      </p>

      {groups.length === 0 && filtering ? (
        <p className="fade-up mt-16 text-center text-[15px] text-ink-3">{t("common.noResults")}</p>
      ) : groups.length === 0 ? (
        <div className="fade-up mt-16 flex flex-col items-center text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-s1 text-ink-3">
            <Receipt size={30} />
          </span>
          <p className="mt-4 text-[17px] font-semibold">{t("entries.emptyTitle", { month: monthName(month) })}</p>
          <p className="mt-1 text-[15px] text-ink-3">{t("entries.emptyText")}</p>
        </div>
      ) : (
        <div className="mt-5">
          <AnimatePresence initial={false}>
            {groups.map((g, gi) => (
              <motion.div key={g.key} {...collapse} className={`overflow-hidden ${gi ? "pt-8" : ""}`}>
                <Reveal>
                  {g.date && (
                    <div className="mb-1.5 flex items-baseline justify-between px-4 text-[13px] text-ink-3">
                      <h2 className="uppercase tracking-[0.04em]">{dayLabel(g.date, today)}</h2>
                      <span className="tnum">{formatMoney(sum(g.entries))}</span>
                    </div>
                  )}
                  <ul className="overflow-hidden rounded-[20px] bg-s1">
                    <AnimatePresence initial={false}>
                      {g.entries.map((e) => {
                        const item = itemById.get(e.itemId);
                        const cat = item && catById.get(item.categoryId);
                        return (
                          <EntryRow
                            key={e.id}
                            entry={e}
                            item={item}
                            category={cat}
                            sub={item?.subcategoryId ? subById.get(item.subcategoryId) : undefined}
                            detail={byAmount ? `${cat?.name ?? ""} · ${dayLabel(e.date, today)}` : undefined}
                            // com uma linha aberta, tocar noutra só fecha (como no iPhone)
                            onClick={() => (openId ? setSwiped(null) : p.onOpen(e.id))}
                            onDelete={() => {
                              setSwiped(null);
                              p.onDelete(e.id);
                            }}
                            open={openId === e.id}
                            onSwipeStart={() => openId !== e.id && setSwiped(null)}
                            onOpenChange={(open) => setSwiped(open ? { id: e.id, month } : null)}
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
