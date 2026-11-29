"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import CategoryGlyph from "@/components/CategoryGlyph";
import { AmountPanel, useAmount } from "@/components/Keypad";
import Sheet from "@/components/Sheet";
import { dayOfMonth, isLastDayOfMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Category } from "@/lib/types";

type Props = {
  title: string;
  subtitle: string;
  category?: Category;
  /** "entry": data do registo; "recurring": próxima data da subscrição */
  variant: "entry" | "recurring";
  today: string;
  initialText: string;
  initialDate: string;
  note?: string;
  /** Dia do mês guardado na subscrição (pode ser 31 mesmo com a data em 30 nov) */
  anchorDay?: number;
  deleteWarning: string;
  onSave: (result: { amount: number; date: string }) => void;
  onDelete: () => void;
  onClose: () => void;
};

const fade = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.18 },
};

/** Editar um registo ou uma subscrição: valor, data e apagar */
export default function AmountSheet(p: Props) {
  const amount = useAmount(p.initialText);
  const [date, setDate] = useState(p.initialDate);
  const [confirming, setConfirming] = useState(false);
  const recurring = p.variant === "recurring";
  const keepAnchor =
    p.anchorDay !== undefined && isLastDayOfMonth(date) && p.anchorDay > dayOfMonth(date);
  const day = keepAnchor && p.anchorDay !== undefined ? p.anchorDay : dayOfMonth(date);
  const note = recurring
    ? `Repete ao dia ${day}${day >= 29 ? " ou no último dia do mês" : ""}`
    : p.note;

  return (
    <Sheet label={p.title} onClose={p.onClose}>
      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <CategoryGlyph category={p.category} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-ink-3">{p.subtitle}</p>
            <h2 className="truncate text-[20px] font-semibold leading-tight">{p.title}</h2>
          </div>
        </div>

        <AmountPanel
          text={amount.text}
          onKey={amount.press}
          today={p.today}
          date={date}
          onDate={setDate}
          datePrefix={recurring ? "Próxima" : undefined}
          minDate={recurring ? p.today : undefined}
          maxDate={recurring ? undefined : p.today}
          note={note}
        />

        <div className="mt-4">
          <AnimatePresence mode="wait" initial={false}>
            {confirming ? (
              <motion.div key="confirm" {...fade}>
                <p className="mb-3 text-center text-[14px] text-ink-2">{p.deleteWarning}</p>
                <div className="flex gap-2">
                  <button onClick={() => setConfirming(false)} className="press h-[52px] flex-1 rounded-full bg-s2 text-[17px] font-medium">
                    Cancelar
                  </button>
                  <button onClick={p.onDelete} className="press h-[52px] flex-1 rounded-full bg-crit text-[17px] font-semibold text-white">
                    Apagar
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="main" {...fade} className="flex gap-2">
                <button onClick={() => setConfirming(true)} className="press h-[52px] rounded-full bg-s2 px-5 text-[17px] font-medium text-danger">
                  Apagar
                </button>
                <button
                  disabled={amount.cents <= 0}
                  onClick={() => p.onSave({ amount: amount.cents, date })}
                  className="press h-[52px] flex-1 rounded-full bg-accent text-[17px] font-semibold text-on-accent disabled:opacity-35"
                >
                  {amount.cents > 0 ? `Guardar ${formatMoney(amount.cents)}` : "Guardar"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Sheet>
  );
}
