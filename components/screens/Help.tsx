"use client";

import { CaretDown, PlayCircle } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import LargeTitle from "@/components/LargeTitle";
import { BackButton } from "@/components/NavButtons";
import { noFlash } from "@/components/motion";
import { t, type Key } from "@/lib/i18n";

/** As 6 perguntas mais prováveis sobre a app (pergunta e resposta em lib/locales) */
const QUESTIONS = [1, 2, 3, 4, 5, 6] as const;

/** Ajuda: rever o tutorial e perguntas que abrem a resposta por baixo, como nas listas do iOS */
export default function Help({ onBack, onTour }: { onBack: () => void; onTour: () => void }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <LargeTitle title={t("help.title")} leading={<BackButton onClick={onBack} />} />

      <button
        onClick={onTour}
        className="press fade-up mt-6 flex w-full items-center gap-3 rounded-[14px] bg-s1 px-4 py-3.5 text-start active:bg-s2"
      >
        <PlayCircle size={24} weight="fill" className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-[17px] font-medium">{t("help.tour")}</span>
      </button>

      <div className="fade-up mt-6 overflow-hidden rounded-[14px] bg-s1">
        {QUESTIONS.map((n) => {
          const expanded = open === n;
          return (
            <div
              key={n}
              className="relative after:absolute after:bottom-0 after:start-4 after:end-0 after:h-px after:bg-sep last:after:hidden"
            >
              <button
                onClick={() => setOpen(expanded ? null : n)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-start active:bg-s2"
              >
                <span className="min-w-0 flex-1 text-[17px] font-medium">{t(`help.q${n}` as Key)}</span>
                <CaretDown
                  size={14}
                  weight="bold"
                  className={`shrink-0 text-ink-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    {...noFlash}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 40, opacity: { duration: 0.2 } }}
                    className="overflow-hidden"
                  >
                    <p className="px-4 pb-4 text-[15px] leading-relaxed text-ink-2">{t(`help.a${n}` as Key)}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </>
  );
}
