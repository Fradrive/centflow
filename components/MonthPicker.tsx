"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useState } from "react";
import { noFlash } from "@/components/motion";
import Sheet from "@/components/Sheet";
import { monthKey, monthShort, yearLabel } from "@/lib/dates";
import { isRTL, t } from "@/lib/i18n";

type Props = {
  value: string;
  today: string;
  onSelect: (month: string) => void;
  onClose: () => void;
};

/** Escolher o mês: ano em cima e os 12 meses em grelha */
export default function MonthPicker({ value, today, onSelect, onClose }: Props) {
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const current = monthKey(today);

  return (
    <Sheet label={t("month.pick")} onClose={onClose}>
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between">
          <button
            aria-label={t("month.previousYear")}
            onClick={() => setYear((y) => y - 1)}
            className="press grid h-10 w-10 place-items-center rounded-full bg-fill text-accent"
          >
            <CaretLeft size={18} weight="bold" mirrored={isRTL()} />
          </button>
          <motion.span
            key={year}
            {...noFlash}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="tnum text-[20px] font-semibold"
          >
            {yearLabel(`${year}-01`)}
          </motion.span>
          <button
            aria-label={t("month.nextYear")}
            disabled={year >= Number(current.slice(0, 4))}
            onClick={() => setYear((y) => y + 1)}
            className="press grid h-10 w-10 place-items-center rounded-full bg-fill text-accent disabled:opacity-30"
          >
            <CaretRight size={18} weight="bold" mirrored={isRTL()} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 12 }, (_, i) => {
            const key = `${year}-${String(i + 1).padStart(2, "0")}`;
            const selected = key === value;
            // não se escolhe um mês que ainda não aconteceu
            const future = key > current;
            return (
              <button
                key={key}
                disabled={future}
                onClick={() => {
                  onSelect(key);
                  onClose();
                }}
                className="press relative h-12 rounded-[14px] bg-s2 text-[16px] font-medium capitalize disabled:opacity-30"
              >
                {selected && (
                  <motion.span
                    layoutId="month-selected"
                    className="absolute inset-0 rounded-[14px] bg-accent"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className={`relative ${selected ? "text-on-accent" : key === current ? "text-accent" : ""}`}>
                  {monthShort(key)}
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            onSelect(current);
            onClose();
          }}
          className="press mt-4 h-[52px] w-full rounded-full bg-fill text-[17px] font-semibold text-accent"
        >
          {t("month.thisMonth")}
        </button>
      </div>
    </Sheet>
  );
}
