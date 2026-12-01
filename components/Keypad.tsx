"use client";

import { Backspace, CalendarBlank } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import CalendarPicker from "@/components/CalendarPicker";
import { fade } from "@/components/motion";
import Switch from "@/components/Switch";
import { dayLabel, dayOfMonth, occurrenceAfter, shortDate } from "@/lib/dates";
import { playSound } from "@/lib/feedback";
import { t } from "@/lib/i18n";
import { currencyAffix, currencyDecimals, decimalSeparator, digit, parseAmount } from "@/lib/money";

/** "." é a vírgula decimal (no ecrã aparece o separador da língua) */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"];

/**
 * Valor escrito no teclado, guardado como "6.90"; ao editar, o primeiro dígito
 * substitui o valor antigo (como no iOS). Respeita as casas decimais da moeda.
 */
export function useAmount(initial = "") {
  const [text, setText] = useState(initial);
  const [fresh, setFresh] = useState(Boolean(initial));

  function press(key: string) {
    const replace = fresh && key !== "del";
    const decimals = currencyDecimals();
    setFresh(false);
    setText((current) => {
      const value = replace ? "" : current;
      if (key === "del") return value.slice(0, -1);
      if (key === ".") return decimals === 0 || value.includes(".") ? value : (value || "0") + ".";
      const fraction = value.split(".")[1];
      if (fraction !== undefined && fraction.length >= decimals) return value;
      if (value === "0") return key;
      if (value.replace(".", "").length >= 7) return value;
      return value + key;
    });
  }

  return { text, cents: parseAmount(text), press };
}

/** Texto do teclado com o separador e os algarismos da língua */
const shown = (text: string) =>
  text
    .split("")
    .map((ch) => (ch === "." ? decimalSeparator() : digit(ch)))
    .join("");

type PanelProps = {
  text: string;
  onKey: (key: string) => void;
  today: string;
  date: string;
  onDate: (date: string) => void;
  /** O botão da data diz "Próxima: 29 nov" (subscrições) */
  nextDate?: boolean;
  minDate?: string;
  maxDate?: string;
  /** Mostra o interruptor da subscrição mensal */
  repeat?: boolean;
  onRepeat?: (repeat: boolean) => void;
  note?: string;
};

/** Valor grande, botão da data e teclado (ou calendário quando se toca na data) */
export function AmountPanel(p: PanelProps) {
  const [calendar, setCalendar] = useState(false);
  const day = dayOfMonth(p.date);
  const { symbol, before } = currencyAffix();
  const noDecimals = currencyDecimals() === 0;
  const symbolEl = <span className="font-rounded text-[28px] font-medium text-ink-3">{symbol}</span>;

  return (
    <div>
      <p dir="ltr" className="mt-5 flex items-baseline justify-center gap-2" aria-live="polite">
        {before && symbolEl}
        <span
          className={`font-rounded text-[60px] font-semibold leading-none tracking-[-0.02em] ${
            p.text ? "" : "text-ink-4"
          }`}
        >
          {p.text ? shown(p.text) : digit("0")}
          <span className="caret ms-1 inline-block h-[0.72em] w-[3px] rounded-full bg-accent" />
        </span>
        {!before && symbolEl}
      </p>

      <div className="mt-4 flex justify-center">
        <button
          onClick={() => setCalendar((c) => !c)}
          className={`press flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-medium ${
            calendar ? "bg-accent text-on-accent" : "bg-fill"
          }`}
        >
          <CalendarBlank size={16} weight="bold" className={calendar ? undefined : "text-accent"} />
          {p.nextDate ? t("keypad.nextPrefix", { date: shortDate(p.date) }) : dayLabel(p.date, p.today)}
        </button>
      </div>
      <p className="mb-4 mt-2 min-h-4 text-center text-[13px] text-ink-3">{p.note}</p>

      <AnimatePresence mode="wait" initial={false}>
        {calendar ? (
          <motion.div key="calendar" {...fade(10, 0.2)}>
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
          <motion.div key="keys" {...fade(10, 0.2)}>
            {p.onRepeat && (
              <div className="mb-3 flex items-center gap-3 rounded-[14px] bg-s2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[16px]">{t("keypad.monthly")}</p>
                  <p className="text-[13px] text-ink-3">
                    {p.repeat
                      ? t(day >= 29 ? "keypad.nextShort" : "keypad.next", {
                          date: shortDate(occurrenceAfter(p.today, day)),
                        })
                      : t("keypad.repeats")}
                  </p>
                </div>
                <Switch checked={Boolean(p.repeat)} onChange={p.onRepeat} label={t("keypad.monthly")} />
              </div>
            )}
            <div dir="ltr" className="grid grid-cols-3 gap-2">
              {KEYS.map((key) =>
                key === "." && noDecimals ? (
                  <span key={key} />
                ) : (
                  <button
                    key={key}
                    onClick={() => {
                      playSound("key");
                      p.onKey(key);
                    }}
                    aria-label={key === "del" ? t("keypad.deleteDigit") : key === "." ? decimalSeparator() : key}
                    className="press grid h-[54px] place-items-center rounded-[14px] bg-s2 text-[26px] active:bg-s3"
                  >
                    {key === "del" ? <Backspace size={26} /> : key === "." ? decimalSeparator() : digit(key)}
                  </button>
                ),
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
