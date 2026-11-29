"use client";

import { Trash } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { swap } from "@/components/motion";
import Sheet from "@/components/Sheet";
import TintIcon from "@/components/TintIcon";
import { monthName } from "@/lib/dates";
import { clearAllEntries, clearMonth } from "@/lib/store";

type Props = {
  /** Mês que está aberto no Início */
  month: string;
  monthCount: number;
  totalCount: number;
  onClose: () => void;
};

/** Linha destrutiva: passa, com transição, a uma confirmação no próprio sítio */
function DangerRow({ label, warning, disabled, onConfirm }: { label: string; warning: string; disabled: boolean; onConfirm: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="relative overflow-hidden after:absolute after:bottom-0 after:left-[58px] after:right-0 after:h-px after:bg-sep last:after:hidden">
      <AnimatePresence mode="wait" initial={false}>
        {confirm ? (
          <motion.div key="confirm" {...swap}>
            <div className="px-4 py-3">
              <p className="text-[15px] text-ink-2">{warning}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setConfirm(false)} className="press h-11 flex-1 rounded-full bg-s3 text-[16px] font-medium">
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onConfirm();
                    setConfirm(false);
                  }}
                  className="press h-11 flex-1 rounded-full bg-crit text-[16px] font-semibold text-white"
                >
                  Apagar
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="row"
            {...swap}
            disabled={disabled}
            onClick={() => setConfirm(true)}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-opacity active:bg-s3 disabled:opacity-40"
          >
            <TintIcon icon={Trash} color="#8e8e93" />
            <span className="min-w-0 flex-1 text-[17px] text-danger">{label}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Apagar os registos do mês aberto ou de sempre */
export default function ClearDataSheet({ month, monthCount, totalCount, onClose }: Props) {
  return (
    <Sheet label="Apagar dados" onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 className="text-center text-[17px] font-semibold">Apagar dados</h2>
        <p className="mt-2 px-2 text-center text-[14px] text-ink-3">
          As categorias e as subscrições ficam. Podes repor os registos na Cópia de segurança.
        </p>
        <div className="mt-5 overflow-hidden rounded-[14px] bg-s2">
          <DangerRow
            label={`Apagar registos de ${monthName(month)}`}
            disabled={monthCount === 0}
            warning={`Apaga ${monthCount} ${monthCount === 1 ? "registo" : "registos"} de ${monthName(month)}.`}
            onConfirm={() => clearMonth(month)}
          />
          <DangerRow
            label="Apagar todos os registos"
            disabled={totalCount === 0}
            warning={`Apaga todos os ${totalCount} registos, de sempre.`}
            onConfirm={clearAllEntries}
          />
        </div>
      </div>
    </Sheet>
  );
}
