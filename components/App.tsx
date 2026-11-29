"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import AddSheet, { type NewExpense } from "@/components/AddSheet";
import AmountSheet from "@/components/AmountSheet";
import BackupSheet from "@/components/BackupSheet";
import ClearDataSheet from "@/components/ClearDataSheet";
import CurrencySheet from "@/components/CurrencySheet";
import ManageSheet, { type ManageTarget } from "@/components/ManageSheet";
import MonthPicker from "@/components/MonthPicker";
import TabBar, { type Tab } from "@/components/TabBar";
import Splash from "@/components/Splash";
import Toast, { type ToastData } from "@/components/Toast";
import Categories from "@/components/screens/Categories";
import CategoryDetail from "@/components/screens/CategoryDetail";
import Entries from "@/components/screens/Entries";
import Home from "@/components/screens/Home";
import Settings from "@/components/screens/Settings";
import { msUntilBackupHour, saveDailyBackup } from "@/lib/backup";
import { dayOfMonth, monthKey, occurrenceAfter, todayISO } from "@/lib/dates";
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
type Page =
  | { kind: "categories" }
  | { kind: "category"; id: string }
  | { kind: "settings" };

type Sheet =
  | { kind: "add"; itemId?: string }
  | { kind: "entry"; entryId: string }
  | { kind: "recurring"; recurringId: string }
  | { kind: "manage"; target: ManageTarget }
  | { kind: "month" }
  | { kind: "currency" }
  | { kind: "backup" }
  | { kind: "clear" }
  | null;

const pageVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? "14%" : dir < 0 ? "-10%" : 0, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({
    x: dir > 0 ? "-8%" : dir < 0 ? "12%" : 0,
    opacity: 0,
    transition: { duration: 0.12, ease: "easeIn" as const },
  }),
};

const pageTransition = {
  x: { type: "spring" as const, stiffness: 560, damping: 46 },
  opacity: { duration: 0.14 },
};

export default function App() {
  const state = useStore();
  const [today, setToday] = useState(todayISO);
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [tab, setTab] = useState<Tab>("home");
  const [stack, setStack] = useState<Page[]>([]);
  const [direction, setDirection] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [phase, setPhase] = useState<"intro" | "reveal" | "done">("intro");
  // posição do scroll de cada página, para voltar ao mesmo sítio
  const scrolls = useRef(new Map<string, number>());
  const pendingScroll = useRef(0);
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

  const top = stack[stack.length - 1];
  const pageKey = top ? `${top.kind}:${"id" in top ? top.id : ""}` : tab;

  function navigate(next: { tab?: Tab; stack: Page[] }, dir: number) {
    scrolls.current.set(pageKey, window.scrollY);
    const nextTop = next.stack[next.stack.length - 1];
    const nextKey = nextTop ? `${nextTop.kind}:${"id" in nextTop ? nextTop.id : ""}` : (next.tab ?? tab);
    pendingScroll.current = dir < 0 ? (scrolls.current.get(nextKey) ?? 0) : 0;
    setDirection(dir);
    if (next.tab) setTab(next.tab);
    setStack(next.stack);
  }

  const push = (page: Page) => navigate({ stack: [...stack, page] }, 1);
  const pop = () => navigate({ stack: stack.slice(0, -1) }, -1);
  const goTab = (t: Tab) => {
    if (t === tab && stack.length === 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate({ tab: t, stack: [] }, 0);
  };

  function saveExpense({ itemId, amount, date, repeat }: NewExpense) {
    // o item pode ter acabado de ser criado na própria folha
    const item = getState().items.find((i) => i.id === itemId);
    const day = dayOfMonth(date);
    // sem registos para trás: a próxima cobrança é sempre depois de hoje
    const recurringId = repeat
      ? addRecurring({ itemId, amount, day, next: occurrenceAfter(today, day) })
      : undefined;
    const entryId = addEntry({ itemId, amount, date, recurringId });
    setSheet(null);
    setToast({
      key: entryId,
      text: `${item?.name ?? "Despesa"} · ${formatMoney(amount)}`,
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
      case "backup":
        return <BackupSheet key="backup" onClose={closeSheet} />;
      case "clear":
        return (
          <ClearDataSheet
            key="clear"
            month={month}
            monthCount={state.entries.filter((e) => monthKey(e.date) === month).length}
            totalCount={state.entries.length}
            onClose={closeSheet}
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
            subtitle="Editar registo"
            category={catById.get(item.categoryId)}
            initialText={amountToText(entry.amount)}
            initialDate={entry.date}
            note={entry.recurringId ? "Criado por uma subscrição" : undefined}
            deleteWarning="O registo é apagado de vez."
            onClose={closeSheet}
            onSave={({ amount, date }) => {
              updateEntry(entry.id, { amount, date });
              setSheet(null);
            }}
            onDelete={() => {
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
            subtitle="Subscrição"
            category={catById.get(item.categoryId)}
            initialText={amountToText(rec.amount)}
            initialDate={rec.next}
            anchorDay={rec.day}
            deleteWarning="Deixa de se repetir. Os registos já feitos ficam."
            onClose={closeSheet}
            onSave={({ amount, date }) => {
              updateRecurring(rec.id, { amount, next: date });
              setSheet(null);
            }}
            onDelete={() => {
              deleteRecurring(rec.id);
              setSheet(null);
            }}
          />
        );
      }
    }
  }

  let screen;
  if (top?.kind === "settings") {
    screen = <Settings settings={state.settings} onBack={pop} onCurrency={() => setSheet({ kind: "currency" })}
        onBackup={() => setSheet({ kind: "backup" })}
        onClearData={() => setSheet({ kind: "clear" })}
      />;
  } else if (top?.kind === "categories") {
    screen = (
      <Categories
        state={state}
        month={month}
        onBack={pop}
        onOpen={(id) => push({ kind: "category", id })}
        onManage={(target) => setSheet({ kind: "manage", target })}
      />
    );
  } else if (top?.kind === "category") {
    screen = (
      <CategoryDetail
        state={state}
        categoryId={top.id}
        month={month}
        onBack={pop}
        onTapItem={(itemId) => setSheet({ kind: "add", itemId })}
        onManage={(target) => setSheet({ kind: "manage", target })}
        onSubscription={(recurringId) => setSheet({ kind: "recurring", recurringId })}
      />
    );
  } else if (tab === "entries") {
    screen = (
      <Entries
        state={state}
        month={month}
        today={today}
        onPickMonth={() => setSheet({ kind: "month" })}
        onOpen={(entryId) => setSheet({ kind: "entry", entryId })}
      />
    );
  } else {
    screen = (
      <Home
        state={state}
        month={month}
        today={today}
        onPickMonth={() => setSheet({ kind: "month" })}
        onSettings={() => push({ kind: "settings" })}
        onAllEntries={() => goTab("entries")}
        onCategories={() => push({ kind: "categories" })}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {phase !== "done" && (
          <Splash key="splash" onReveal={revealApp} onDone={finishSplash} />
        )}
      </AnimatePresence>
      {phase !== "intro" && (
        <>
          <main className="mx-auto w-full max-w-md overflow-x-clip px-4 pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
            <AnimatePresence
              mode="wait"
              initial={false}
              custom={direction}
              onExitComplete={() => window.scrollTo({ top: pendingScroll.current, behavior: "instant" })}
            >
              <motion.div
                key={pageKey}
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={pageTransition}
              >
                {screen}
              </motion.div>
            </AnimatePresence>
          </main>

          <TabBar tab={stack.length ? "home" : tab} onChange={goTab} onAdd={() => setSheet({ kind: "add" })} />
          <Toast toast={toast} onDone={hideToast} />
          <AnimatePresence>{renderSheet()}</AnimatePresence>
        </>
      )}
    </MotionConfig>
  );
}
