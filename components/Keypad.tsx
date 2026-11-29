"use client";

import { Backspace, CalendarBlank } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import CalendarPicker from "@/components/CalendarPicker";
import Switch from "@/components/Switch";
import { dayLabel, dayOfMonth, occurrenceAfter, shortDate } from "@/lib/dates";
import { currencySymbol, parseAmount } from "@/lib/money";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "del"];

/** Valor escrito no teclado; ao editar, o primeiro dígito substitui o valor antigo (como no iOS) */
export function useAmount(initial = "") {
  const [text, setText] = useState(initial);
  const [fresh, setFresh] = useState(Boolean(initial));

  function press(key: string) {
    const replace = fresh && key !== "del";
    setFresh(false);
    setText((current) => {
      const t = replace ? "" : current;
      if (key === "del") return t.slice(0, -1);
      if (key === ",") return t.includes(",") ? t : (t || "0") + ",";
      const decimals = t.split(",")[1];
      if (decimals !== undefined && decimals.length >= 2) return t;
      if (t === "0") return key;
      if (t.replace(",", "").length >= 7) return t;
      return t + key;
    });
  }

  return { text, cents: parseAmount(text), press };
}

type PanelProps = {
  text: string;
  onKey: (key: string) => void;
  today: string;
  date: string;
  onDate: (date: string) => void;
  /** Texto antes da data no botão (ex.: "Próxima") */
  datePrefix?: string;
  minDate?: string;
  maxDate?: string;
  /** Mostra o interruptor da subscrição mensal */
  repeat?: boolean;
  onRepeat?: (repeat: boolean) => void;
  note?: string;
};

const swap = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.2 },
};

/** Valor grande, botão da data e teclado (ou calendário quando se toca na data) */
export function AmountPanel(p: PanelProps) {
  const [calendar, setCalendar] = useState(false);
  const label = p.date === p.today ? "Hoje" : dayLabel(p.date, p.today);
  const day = dayOfMonth(p.date);

  return (
    <div>
      <p
        className="mt-5 flex items-baseline justify-center gap-2"
        aria-live="polite"
      >
        <span
          className={`font-rounded text-[60px] font-semibold leading-none tracking-[-0.02em] ${
            p.text ? "" : "text-ink-4"
          }`}
        >
          {p.text || "0"}
          <span className="caret ml-1 inline-block h-[0.72em] w-[3px] rounded-full bg-accent" />
        </span>
        <span className="font-rounded text-[28px] font-medium text-ink-3">
          {currencySymbol()}
        </span>
      </p>

      <div className="mt-4 flex justify-center">
        <button
          onClick={() => setCalendar((c) => !c)}
          className={`press flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-medium ${
            calendar ? "bg-accent text-on-accent" : "bg-fill"
          }`}
        >
          <CalendarBlank
            size={16}
            weight="bold"
            className={calendar ? undefined : "text-accent"}
          />
          {p.datePrefix ? `${p.datePrefix}: ${shortDate(p.date)}` : label}
        </button>
      </div>
      <p className="mb-4 mt-2 min-h-4 text-center text-[13px] text-ink-3">{p.note}</p>

      <AnimatePresence mode="wait" initial={false}>
        {calendar ? (
          <motion.div key="calendar" {...swap}>
            <CalendarPicker
              value={p.date}
              today={p.today}
              min={p.minDate}
              max={p.maxDate}
              onChange={(d) => {
                p.onDate(d);
                setCalendar(false);
              }}
            />
          </motion.div>
        ) : (
          <motion.div key="keys" {...swap}>
            {p.onRepeat && (
              <div className="mb-3 flex items-center gap-3 rounded-[14px] bg-s2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[16px]">Subscrição mensal</p>
                  <p className="text-[13px] text-ink-3">
                    {p.repeat
                      ? `Próxima a ${shortDate(occurrenceAfter(p.today, day))}${
                          day >= 29 ? " · meses curtos: último dia" : ""
                        }`
                      : "Repete todos os meses no mesmo dia"}
                  </p>
                </div>
                <Switch
                  checked={Boolean(p.repeat)}
                  onChange={p.onRepeat}
                  label="Subscrição mensal"
                />
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              {KEYS.map((key) => (
                <button
                  key={key}
                  onClick={() => p.onKey(key)}
                  aria-label={key === "del" ? "Apagar dígito" : key}
                  className="press grid h-[54px] place-items-center rounded-[14px] bg-s2 text-[26px] active:bg-s3"
                >
                  {key === "del" ? <Backspace size={26} /> : key}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
