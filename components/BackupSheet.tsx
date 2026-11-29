"use client";

import { ArrowCounterClockwise, Export, FolderOpen } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Sheet from "@/components/Sheet";
import { exportBackup, listBackups, parseBackup, type Backup } from "@/lib/backup";
import { dayLabel, todayISO } from "@/lib/dates";
import { restoreState, useStore } from "@/lib/store";

type Props = {
  onClose: () => void;
};

/** Cópias diárias automáticas + guardar/repor um ficheiro */
export default function BackupSheet({ onClose }: Props) {
  const state = useStore();
  const today = todayISO();
  const [backups, setBackups] = useState<Backup[] | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listBackups()
      .then(setBackups)
      .catch(() => setBackups([]));
  }, []);

  function restore(data: unknown, label: string) {
    setMessage(restoreState(data) ? `Dados repostos: ${label}.` : "Esse ficheiro não é uma cópia do centflow.");
    setConfirm(null);
  }

  return (
    <Sheet label="Cópia de segurança" onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 className="text-center text-[17px] font-semibold">Cópia de segurança</h2>
        <p className="mt-2 px-2 text-center text-[14px] text-ink-3">
          Todos os dias às 4h a app guarda sozinha uma cópia neste telemóvel (os últimos 7 dias). Se a app estiver fechada a essa hora, a cópia é feita quando a abrires.
        </p>

        <h3 className="mb-1.5 mt-5 px-4 text-[13px] uppercase tracking-[0.04em] text-ink-3">Cópias diárias</h3>
        <ul className="overflow-hidden rounded-[14px] bg-s2">
          {backups === null ? (
            <li className="px-4 py-3.5 text-[15px] text-ink-3">A carregar…</li>
          ) : backups.length === 0 ? (
            <li className="px-4 py-3.5 text-[15px] text-ink-3">A primeira cópia é feita hoje.</li>
          ) : (
            backups.map((b) => (
              <li key={b.date} className="relative after:absolute after:bottom-0 after:left-4 after:right-0 after:h-px after:bg-sep last:after:hidden">
                <AnimatePresence mode="wait" initial={false}>
                  {confirm === b.date ? (
                    <motion.div key="confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-4">
                      <p className="text-[15px] text-ink-2">
                        Repor os dados de {dayLabel(b.date, today).toLowerCase()}? O que fizeste depois perde-se.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={() => setConfirm(null)} className="press h-11 flex-1 rounded-full bg-s3 text-[16px] font-medium">
                          Cancelar
                        </button>
                        <button onClick={() => restore(b.data, dayLabel(b.date, today).toLowerCase())} className="press h-11 flex-1 rounded-full bg-accent text-[16px] font-semibold text-on-accent">
                          Repor
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key="row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px]">{dayLabel(b.date, today)}</span>
                        <span className="block text-[13px] text-ink-3">{b.entries} registos</span>
                      </span>
                      <button onClick={() => setConfirm(b.date)} className="press flex items-center gap-1 rounded-full bg-fill px-3 py-1.5 text-[14px] font-semibold text-accent">
                        <ArrowCounterClockwise size={14} weight="bold" />
                        Repor
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            ))
          )}
        </ul>

        <div className="mt-5 space-y-2">
          <button
            onClick={async () => {
              const result = await exportBackup(state);
              if (result !== "cancelled") setMessage(result === "shared" ? "Cópia exportada." : "Cópia descarregada.");
            }}
            className="press flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-semibold text-on-accent"
          >
            <Export size={20} weight="bold" />
            Guardar cópia em Ficheiros
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            className="press flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-s2 text-[17px] font-medium"
          >
            <FolderOpen size={20} weight="bold" className="text-accent" />
            Repor de um ficheiro
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json,text/plain"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                restore(parseBackup(await file.text()), file.name);
              } catch {
                setMessage("Esse ficheiro não é uma cópia do centflow.");
              }
            }}
          />
        </div>

        <p className="mt-3 min-h-5 text-center text-[14px] font-medium text-accent">{message}</p>
        <p className="mt-1 px-2 text-center text-[13px] text-ink-3">
          As cópias diárias ficam neste telemóvel: se apagares os dados do Safari, vão também. Guarda de vez em quando uma cópia em Ficheiros/iCloud.
        </p>
      </div>
    </Sheet>
  );
}
