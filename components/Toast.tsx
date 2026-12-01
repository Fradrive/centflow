"use client";

import { CheckCircle } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { noFlash } from "@/components/motion";
import { t } from "@/lib/i18n";

export type ToastData = {
  key: string;
  text: string;
  undo?: () => void;
};

type Props = {
  toast: ToastData | null;
  onDone: () => void;
};

/** Confirmação curta por cima da barra de separadores, com "Desfazer" */
export default function Toast({ toast, onDone }: Props) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDone, 3750);
    return () => clearTimeout(timer);
  }, [toast, onDone]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-40 flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            {...noFlash}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4, ease: "easeOut" } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full bg-[var(--toast)] py-2 ps-3 pe-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          >
            <CheckCircle size={20} weight="fill" className="text-accent" />
            <span className="min-w-0 truncate text-[15px]">{toast.text}</span>
            {toast.undo && (
              <button
                onClick={() => {
                  toast.undo?.();
                  onDone();
                }}
                className="shrink-0 rounded-full px-3 py-1 text-[15px] font-semibold text-accent active:bg-white/10"
              >
                {t("toast.undo")}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
