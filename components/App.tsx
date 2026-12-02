"use client";

import { AnimatePresence, MotionConfig } from "motion/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import AddSheet, { type NewExpense } from "@/components/AddSheet";
import AmountSheet from "@/components/AmountSheet";
import BackupSheet from "@/components/BackupSheet";
import ClearDataSheet from "@/components/ClearDataSheet";
import FilterSheet from "@/components/FilterSheet";
import CurrencySheet from "@/components/CurrencySheet";
import LanguageSheet from "@/components/LanguageSheet";
import ManageSheet, { type ManageTarget } from "@/components/ManageSheet";
import MonthPicker from "@/components/MonthPicker";
import NameSheet from "@/components/NameSheet";
import Onboarding from "@/components/Onboarding";
import Tour from "@/components/Tour";
import { IntroContext } from "@/components/intro";
import Page, { FADE_MS, PAGE_MS, scrollPageToTop, type PageRole } from "@/components/Page";
import TabBar, { type Tab } from "@/components/TabBar";
import Splash from "@/components/Splash";
import Toast, { type ToastData } from "@/components/Toast";
import { useStatusBarTap, useSwipeBack } from "@/components/useSwipeBack";
import Categories from "@/components/screens/Categories";
import CategoryDetail from "@/components/screens/CategoryDetail";
import Entries from "@/components/screens/Entries";
import Help from "@/components/screens/Help";
import Home from "@/components/screens/Home";
import Settings from "@/components/screens/Settings";
import { msUntilBackupHour, saveDailyBackup } from "@/lib/backup";
import { NO_FILTERS, type EntryFilters } from "@/lib/filters";
import { dayOfMonth, monthKey, occurrenceAfter, todayISO } from "@/lib/dates";
import { playSound } from "@/lib/feedback";
import { isRTL, t } from "@/lib/i18n";
import { amountToText, formatMoney } from "@/lib/money";
import {
  addEntry,
  addRecurring,
  deleteEntry,
  deleteRecurring,
  getState,
  syncRecurring,
  updateEntry,
  updateRecurring,
  useStore,
} from "@/lib/store";

/** Páginas que entram por cima do separador (como o "push" do iOS) */
type Route =
  | { kind: "categories" }
  | { kind: "category"; id: string }
  | { kind: "settings" }
  | { kind: "help" };

type Sheet =
  | { kind: "add"; itemId?: string }
  | { kind: "entry"; entryId: string }
  | { kind: "recurring"; recurringId: string }
  | { kind: "manage"; target: ManageTarget }
  | { kind: "month" }
  | { kind: "currency" }
  | { kind: "language" }
  | { kind: "name" }
  | { kind: "backup" }
  | { kind: "clear" }
  | { kind: "filters" }
  | null;

/** Transição em curso entre duas páginas (a que sai pode já não estar na pilha) */
type Transition = {
  kind: "push" | "pop" | "fade";
  from: string;
  to: string;
  leaving: Route | null;
};

const keyOf = (r: Route) => `${r.kind}:${"id" in r ? r.id : ""}`;
const tabKey = (tab: Tab) => `tab:${tab}`;

export default function App() {
  const state = useStore();
  const [today, setToday] = useState(todayISO);
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [tab, setTab] = useState<Tab>("home");
  // os separadores ficam montados depois da primeira visita (guardam o scroll, como no iOS)
  const [seen, setSeen] = useState<Tab[]>(["home"]);
  const [stack, setStack] = useState<Route[]>([]);
  const [transition, setTransition] = useState<Transition | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  // pesquisa e filtros dos Registos (a folha dos filtros conta quantos ficam)
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<EntryFilters>(NO_FILTERS);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [phase, setPhase] = useState<"intro" | "reveal" | "done">("intro");
  const [touring, setTouring] = useState(false);
  // o resumo vazio mostra um exemplo a partir do passo dele até ao fim do tutorial
  const [tourDemo, setTourDemo] = useState(false);
  const closeSheet = useCallback(() => setSheet(null), []);
  const hideToast = useCallback(() => setToast(null), []);
  const revealApp = useCallback(() => setPhase("reveal"), []);
  const finishSplash = useCallback(() => setPhase("done"), []);

  // Ao voltar à app: atualiza o dia e regista as subscrições que entretanto venceram
  // ... e faz a cópia de segurança do dia (uma por dia, no telemóvel)
  useEffect(() => {
    syncRecurring();
    saveDailyBackup(getState()).catch(() => {});
    navigator.storage?.persist?.().catch(() => false);
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setToday(todayISO());
      syncRecurring();
      saveDailyBackup(getState()).catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);
    // com a app aberta, a cópia do dia é feita às 4h
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        saveDailyBackup(getState()).catch(() => {});
        schedule();
      }, msUntilBackupHour());
    };
    schedule();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearTimeout(timer);
    };
  }, []);

  // Tema: segue o sistema ou fica fixo em claro/escuro
  const theme = state.settings.theme;
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const resolved = theme === "system" ? (media.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = resolved;
      // cor da barra do Safari a acompanhar o tema
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", resolved === "light" ? "#f2f2f7" : "#000000");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  // Idioma: atributos do documento (leitores de ecrã, árabe da direita para a esquerda)
  const lang = state.settings.language;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL() ? "rtl" : "ltr";
  }, [lang]);

  // A transição acaba sozinha (sem depender de eventos que o iPhone às vezes não manda)
  useEffect(() => {
    if (!transition) return;
    const timer = setTimeout(() => setTransition(null), (transition.kind === "fade" ? FADE_MS : PAGE_MS) + 60);
    return () => clearTimeout(timer);
  }, [transition]);

  const top = stack[stack.length - 1];
  const topKey = top ? keyOf(top) : tabKey(tab);

  /**
   * Muda de página; durante uma transição os toques são ignorados (como no iOS).
   * "none": sem animação (o gesto de deslizar para voltar já fez o movimento).
   */
  function navigate(next: { tab?: Tab; stack: Route[] }, kind: Transition["kind"] | "none") {
    if (transition) return;
    const nextTab = next.tab ?? tab;
    const nextTop = next.stack[next.stack.length - 1];
    const to = nextTop ? keyOf(nextTop) : tabKey(nextTab);
    if (to === topKey) return;
    // quem sai e já não está na nova pilha continua visível até ao fim da animação
    const leaving = top && !next.stack.some((r) => keyOf(r) === topKey) ? top : null;
    if (kind !== "none") setTransition({ kind, from: topKey, to, leaving });
    if (!seen.includes(nextTab)) setSeen([...seen, nextTab]);
    setTab(nextTab);
    setStack(next.stack);
  }

  // deslizar da borda para voltar, e tocar na barra de estado para subir ao topo
  useSwipeBack({
    enabled: stack.length > 0 && !transition && !sheet,
    topKey,
    underKey: stack.length > 1 ? keyOf(stack[stack.length - 2]) : tabKey(tab),
    onBack: () => navigate({ stack: stack.slice(0, -1) }, "none"),
  });
  useStatusBarTap(() => scrollPageToTop(topKey));

  /** Tutorial dos blocos: volta ao topo do Início e começa quando a transição acabar */
  function startTour() {
    if (stack.length || tab !== "home") navigate({ tab: "home", stack: [] }, "fade");
    scrollPageToTop(tabKey("home"), false);
    window.setTimeout(() => setTouring(true), 480);
  }

  function endTour() {
    setTouring(false);
    scrollPageToTop(tabKey("home"));
    // só depois de voltar ao topo, com o resumo já fora do ecrã (senão a página dava um salto)
    window.setTimeout(() => setTourDemo(false), 700);
  }

  const push = (route: Route) => navigate({ stack: [...stack, route] }, "push");
  const pop = () => navigate({ stack: stack.slice(0, -1) }, "pop");
  const goTab = (next: Tab, fromTop = false) => {
    if (next === tab) {
      // tocar no separador aberto: volta à raiz ou sobe ao topo
      if (stack.length) navigate({ stack: [] }, "pop");
      else scrollPageToTop(tabKey(next));
      return;
    }
    if (fromTop) scrollPageToTop(tabKey(next), false);
    navigate({ tab: next, stack: [] }, "fade");
  };

  function roleOf(key: string): PageRole {
    if (transition?.to === key) {
      return transition.kind === "push" ? "push-in" : transition.kind === "pop" ? "pop-in" : "fade-in";
    }
    if (transition?.from === key) {
      return transition.kind === "push" ? "push-under" : transition.kind === "pop" ? "pop-out" : "fade-under";
    }
    return key === topKey ? "top" : "covered";
  }

  function saveExpense({ itemId, amount, date, repeat }: NewExpense) {
    // o item pode ter acabado de ser criado na própria folha
    const item = getState().items.find((i) => i.id === itemId);
    const day = dayOfMonth(date);
    // sem registos para trás: a próxima cobrança é sempre depois de hoje
    const recurringId = repeat
      ? addRecurring({ itemId, amount, day, next: occurrenceAfter(today, day) })
      : undefined;
    const entryId = addEntry({ itemId, amount, date, recurringId });
    playSound("save");
    setSheet(null);
    setToast({
      key: entryId,
      text: `${item?.name ?? t("toast.expense")} · ${formatMoney(amount)}`,
      undo: () => {
        deleteEntry(entryId);
        if (recurringId) deleteRecurring(recurringId);
      },
    });
  }

  const itemById = new Map(state.items.map((i) => [i.id, i]));
  const catById = new Map(state.categories.map((c) => [c.id, c]));

  function renderSheet() {
    if (!sheet) return null;
    switch (sheet.kind) {
      case "add":
        return (
          <AddSheet key="add" state={state} today={today} itemId={sheet.itemId} onSave={saveExpense} onClose={closeSheet} />
        );
      case "manage":
        return <ManageSheet key="manage" target={sheet.target} onClose={closeSheet} />;
      case "month":
        return <MonthPicker key="month" value={month} today={today} onSelect={setMonth} onClose={closeSheet} />;
      case "currency":
        return <CurrencySheet key="currency" value={state.settings.currency} onClose={closeSheet} />;
      case "language":
        return <LanguageSheet key="language" value={state.settings.language} onClose={closeSheet} />;
      case "name":
        return <NameSheet key="name" value={state.settings.name ?? ""} onClose={closeSheet} />;
      case "backup":
        return <BackupSheet key="backup" onClose={closeSheet} />;
      case "filters":
        return (
          <FilterSheet
            key="filters"
            state={state}
            filters={filters}
            month={month}
            today={today}
            query={query}
            onChange={setFilters}
            onClose={closeSheet}
          />
        );
      case "clear":
        return (
          <ClearDataSheet
            key="clear"
            month={month}
            monthCount={state.entries.filter((e) => monthKey(e.date) === month).length}
            totalCount={state.entries.length}
            onClose={closeSheet}
            onReset={() => {
              setSheet(null);
              setTouring(false);
              setTourDemo(false);
              setToast(null);
              setStack([]);
              setTab("home");
              setMonth(monthKey(todayISO()));
              scrollPageToTop(tabKey("home"), false);
            }}
          />
        );
      case "entry": {
        const entry = state.entries.find((e) => e.id === sheet.entryId);
        const item = entry && itemById.get(entry.itemId);
        if (!entry || !item) return null;
        return (
          <AmountSheet
            key={`entry-${entry.id}`}
            variant="entry"
            today={today}
            title={item.name}
            subtitle={t("amount.editEntry")}
            category={catById.get(item.categoryId)}
            initialText={amountToText(entry.amount)}
            initialDate={entry.date}
            note={entry.recurringId ? t("amount.fromSubscription") : undefined}
            deleteWarning={t("amount.deleteEntry")}
            onClose={closeSheet}
            onSave={({ amount, date }) => {
              playSound("save");
              updateEntry(entry.id, { amount, date });
              setSheet(null);
            }}
            onDelete={() => {
              playSound("delete");
              deleteEntry(entry.id);
              setSheet(null);
            }}
          />
        );
      }
      case "recurring": {
        const rec = state.recurring.find((r) => r.id === sheet.recurringId);
        const item = rec && itemById.get(rec.itemId);
        if (!rec || !item) return null;
        return (
          <AmountSheet
            key={`recurring-${rec.id}`}
            variant="recurring"
            today={today}
            title={item.name}
            subtitle={t("amount.subscription")}
            category={catById.get(item.categoryId)}
            initialText={amountToText(rec.amount)}
            initialDate={rec.next}
            anchorDay={rec.day}
            deleteWarning={t("amount.deleteSubscription")}
            onClose={closeSheet}
            onSave={({ amount, date }) => {
              playSound("save");
              updateRecurring(rec.id, { amount, next: date });
              setSheet(null);
            }}
            onDelete={() => {
              playSound("delete");
              deleteRecurring(rec.id);
              setSheet(null);
            }}
          />
        );
      }
    }
  }

  function screenFor(route: Route): ReactNode {
    switch (route.kind) {
      case "settings":
        return (
          <Settings
            settings={state.settings}
            onBack={pop}
            onName={() => setSheet({ kind: "name" })}
            onLanguage={() => setSheet({ kind: "language" })}
            onCurrency={() => setSheet({ kind: "currency" })}
            onBackup={() => setSheet({ kind: "backup" })}
            onClearData={() => setSheet({ kind: "clear" })}
            onHelp={() => push({ kind: "help" })}
          />
        );
      case "help":
        return <Help onBack={pop} onTour={startTour} />;
      case "categories":
        return (
          <Categories
            state={state}
            month={month}
            onBack={pop}
            onOpen={(id) => push({ kind: "category", id })}
            onManage={(target) => setSheet({ kind: "manage", target })}
          />
        );
      case "category":
        return (
          <CategoryDetail
            state={state}
            categoryId={route.id}
            month={month}
            onBack={pop}
            onTapItem={(itemId) => setSheet({ kind: "add", itemId })}
            onManage={(target) => setSheet({ kind: "manage", target })}
            onSubscription={(recurringId) => setSheet({ kind: "recurring", recurringId })}
          />
        );
    }
  }

  // Todas as páginas montadas: os separadores visitados, a pilha e a que está a sair
  const pages: { key: string; node: ReactNode }[] = [
    {
      key: tabKey("home"),
      node: (
        <Home
          state={state}
          month={month}
          today={today}
          onPickMonth={() => setSheet({ kind: "month" })}
          onSettings={() => push({ kind: "settings" })}
          onAllEntries={() => goTab("entries", true)}
          onCategories={() => push({ kind: "categories" })}
          tourDemo={tourDemo}
        />
      ),
    },
  ];
  if (seen.includes("entries")) {
    pages.push({
      key: tabKey("entries"),
      node: (
        <Entries
          state={state}
          month={month}
          today={today}
          onPickMonth={() => setSheet({ kind: "month" })}
          onSettings={() => push({ kind: "settings" })}
          query={query}
          filters={filters}
          onQuery={setQuery}
          onFilters={setFilters}
          onOpenFilters={() => setSheet({ kind: "filters" })}
          onOpen={(entryId) => setSheet({ kind: "entry", entryId })}
          onDelete={(entryId) => {
            playSound("delete");
            deleteEntry(entryId);
          }}
        />
      ),
    });
  }
  for (const route of stack) pages.push({ key: keyOf(route), node: screenFor(route) });
  if (transition?.leaving) pages.push({ key: keyOf(transition.leaving), node: screenFor(transition.leaving) });

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {phase !== "done" && <Splash key="splash" onReveal={revealApp} onDone={finishSplash} />}
      </AnimatePresence>
      {phase !== "intro" && (
        <>
          <IntroContext.Provider value={phase === "done"}>
          <main>
            {pages.map(({ key, node }) => (
              <Page key={key} id={key} role={roleOf(key)}>
                {node}
              </Page>
            ))}
          </main>
          </IntroContext.Provider>

          <TabBar tab={tab} onChange={(next) => goTab(next)} onAdd={() => setSheet({ kind: "add" })} />
          <Toast toast={toast} onDone={hideToast} />
          <AnimatePresence>
            {!state.settings.onboarded && (
              <Onboarding
                key="onboarding"
                ready={phase === "done"}
                onLanguage={() => setSheet({ kind: "language" })}
                onFinish={startTour}
              />
            )}
          </AnimatePresence>
          <AnimatePresence>{touring && <Tour key="tour" onDone={endTour} onStep={(target) => target === "summary" && setTourDemo(true)} />}</AnimatePresence>
          <AnimatePresence>{renderSheet()}</AnimatePresence>
        </>
      )}
    </MotionConfig>
  );
}
