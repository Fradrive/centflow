import { iso, todayISO } from "./dates";
import { t } from "./i18n";
import type { State } from "./types";

const DB = "centflow";
const STORE = "backups";
/** Quantas cópias diárias se guardam */
const KEEP = 7;
/** Hora a que começa o "dia" das cópias */
const BACKUP_HOUR = 4;

/** Dia a que pertence a cópia: antes das 4h ainda conta como o dia anterior */
function backupDay(now = new Date()): string {
  const d = new Date(now.getTime() - BACKUP_HOUR * 3600 * 1000);
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Milissegundos até às próximas 4h */
export function msUntilBackupHour(now = new Date()): number {
  const next = new Date(now);
  next.setHours(BACKUP_HOUR, 0, 5, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}

export type Backup = {
  date: string;
  entries: number;
  data: State;
};

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "date" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Apaga todas as cópias diárias deste telemóvel */
export async function clearBackups(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  await run("readwrite", (s) => s.clear());
}

/** Cópias guardadas no telemóvel, a mais recente primeiro */
export async function listBackups(): Promise<Backup[]> {
  const all = await run<Backup[]>("readonly", (s) => s.getAll() as IDBRequest<Backup[]>);
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Uma cópia por dia, às 4h (ou na primeira abertura depois das 4h, se a app estava
 * fechada). Ficam só as 7 mais recentes.
 */
export async function saveDailyBackup(state: State): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const date = backupDay();
  const all = await listBackups();
  if (all.some((b) => b.date === date)) return;
  await run("readwrite", (s) => s.put({ date, entries: state.entries.length, data: state }));
  const old = [{ date } as Backup, ...all].slice(KEEP);
  await Promise.all(old.map((b) => run("readwrite", (s) => s.delete(b.date))));
}

/**
 * Exporta uma cópia em ficheiro: no iPhone abre o menu Partilhar do sistema
 * (para guardar em Ficheiros/iCloud); se não der, descarrega o ficheiro.
 */
export async function exportBackup(state: State): Promise<"shared" | "downloaded" | "cancelled"> {
  const name = `${t("backup.fileName")}-${todayISO()}.json`;
  const json = JSON.stringify({ app: "centflow", version: 1, data: state });
  for (const type of ["application/json", "text/plain"]) {
    const file = new File([json], name, { type });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t("backup.shareTitle") });
        return "shared";
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      }
    }
  }
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}

/** Lê um ficheiro de cópia (aceita o formato exportado ou o estado direto) */
export function parseBackup(text: string): unknown {
  const parsed: unknown = JSON.parse(text);
  return parsed && typeof parsed === "object" && "data" in parsed
    ? (parsed as { data: unknown }).data
    : parsed;
}
