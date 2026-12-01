"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import { LOGO_COLOR, LogoMark } from "@/components/Logo";
import { noFlash } from "@/components/motion";

type Props = {
  /** O Início já pode montar por baixo (ainda tapado) */
  onReveal: () => void;
  /** Começa a saída: o preto fica transparente e o Início aparece aos poucos */
  onDone: () => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

/** Abertura: o logo desenha-se, "centflow" aparece e sai dividido para os lados */
export default function Splash({ onReveal, onDone }: Props) {
  useEffect(() => {
    const reveal = setTimeout(onReveal, 700);
    const done = setTimeout(onDone, 1050);
    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  }, [onReveal, onDone]);

  const letters = (text: string, offset: number) =>
    text.split("").map((ch, i) => (
      <motion.span
        key={i}
        {...noFlash}
        className="inline-block"
        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.4, ease, delay: 0.15 + (offset + i) * 0.03 }}
      >
        {ch}
      </motion.span>
    ));

  return (
    <motion.div
      {...noFlash}
      className="fixed inset-0 z-[100] grid place-items-center"
      style={{ backgroundColor: "rgb(0, 0, 0)", backdropFilter: "blur(24px)" }}
      exit={{ backgroundColor: "rgba(0, 0, 0, 0)", backdropFilter: "blur(0px)" }}
      transition={{ duration: 0.6, ease, delay: 0.05 }}
      aria-hidden
    >
      <div dir="ltr" className="flex flex-col items-center gap-4 [--logo-1:#4af7df] [--logo-2:#14e0c2] [--logo-3:#009c86] [--logo-glow:initial]">
        {/* o círculo desenha-se, depois o ¢ e os seus dois traços */}
        <motion.svg
          {...noFlash}
          viewBox="0 0 100 100"
          className="h-[84px] w-[84px] overflow-visible"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.6, opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.4, ease }}
        >
          <LogoMark draw />
        </motion.svg>

        <div className="flex text-[36px] font-bold tracking-[-0.02em] text-white">
          <motion.span
            {...noFlash}
            exit={{ x: -120, opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.4, ease }}
          >
            {letters("cent", 0)}
          </motion.span>
          <motion.span
            {...noFlash}
            exit={{ x: 120, opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.4, ease }}
            style={{ color: LOGO_COLOR }}
          >
            {letters("flow", 4)}
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}
