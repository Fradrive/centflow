"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { noFlash } from "@/components/motion";
import {
  dateInMonth,
  dayOfMonth,
  daysInMonth,
  firstDayOfWeek,
  monthKey,
  monthTitle,
  shiftMonth,
  weekday,
  weekdayInitials,
  yearLabel,
} from "@/lib/dates";
import { isRTL, num, t } from "@/lib/i18n";

type Props = {
  value: string;
  today: string;
  onChange: (date: string) => void;
  /** Dias fora de [min, max] ficam desativados */
  min?: string;
  max?: string;
};

/** Calendário do mês ao estilo iOS (a semana começa no dia habitual da língua) */
export default function CalendarPicker({ value, today, onChange, min, max }: Props) {
  const [view, setView] = useState(monthKey(value));
  const [direction, setDirection] = useState(1);
  const offset = (weekday(`${view}-01`) - firstDayOfWeek() + 7) % 7;
  const days = Array.from({ length: daysInMonth(view) }, (_, i) => i + 1);
  const shift = (isRTL() ? -1 : 1) * direction * 40;

  function go(delta: number) {
    setDirection(delta);
    setView((v) => shiftMonth(v, delta));
  }

  return (
    <div className="rounded-[20px] bg-s2 px-3 pb-3 pt-2">
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="text-[16px] font-semibold">
          {monthTitle(view)} {yearLabel(view)}
        </span>
        <div className="flex gap-1 text-accent">
          <button
            aria-label={t("calendar.previous")}
            disabled={min !== undefined && view <= monthKey(min)}
            onClick={() => go(-1)}
            className="press grid h-9 w-9 place-items-center rounded-full disabled:opacity-30"
          >
            <CaretLeft size={18} weight="bold" mirrored={isRTL()} />
          </button>
          <button
            aria-label={t("calendar.next")}
            disabled={max !== undefined && view >= monthKey(max)}
            onClick={() => go(1)}
            className="press grid h-9 w-9 place-items-center rounded-full disabled:opacity-30"
          >
            <CaretRight size={18} weight="bold" mirrored={isRTL()} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-ink-3">
        {weekdayInitials().map((d, i) => (
          <span key={i} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={shift}>
          <motion.div
            key={view}
            {...noFlash}
            custom={shift}
            variants={{
              enter: (s: number) => ({ opacity: 0, x: s }),
              center: { opacity: 1, x: 0 },
              exit: (s: number) => ({ opacity: 0, x: -s }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="grid grid-cols-7 gap-y-1"
          >
            {Array.from({ length: offset }, (_, i) => (
              <span key={`b${i}`} />
            ))}
            {days.map((d) => {
              const date = dateInMonth(view, d);
              const selected = date === value;
              const disabled = (min !== undefined && date < min) || (max !== undefined && date > max);
              return (
                <button
                  key={d}
                  disabled={disabled}
                  onClick={() => onChange(date)}
                  className="grid h-10 place-items-center disabled:opacity-30"
                >
                  <span
                    className={`tnum grid h-9 w-9 place-items-center rounded-full text-[17px] transition-colors ${
                      selected
                        ? "bg-accent font-semibold text-on-accent"
                        : date === today
                          ? "font-semibold text-accent"
                          : ""
                    }`}
                  >
                    {num(dayOfMonth(date))}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
