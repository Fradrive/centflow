"use client";

import { motion } from "motion/react";
import { useEffect } from "react";

type Props = {
  /** O Início já pode montar por baixo (ainda tapado) */
  onReveal: () => void;
  /** Começa a saída: o preto fica transparente e o Início aparece aos poucos */
  onDone: () => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

/** Abertura: os traços do logo desenham-se, "centflow" aparece e sai dividido para os lados */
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
      className="fixed inset-0 z-[100] grid place-items-center"
      style={{ backgroundColor: "rgb(0, 0, 0)", backdropFilter: "blur(24px)" }}
      exit={{ backgroundColor: "rgba(0, 0, 0, 0)", backdropFilter: "blur(0px)" }}
      transition={{ duration: 0.6, ease, delay: 0.05 }}
      aria-hidden
    >
      <div className="flex flex-col items-center gap-5">
        {/* logo: arco exterior, arco interior que acaba na seta, e o ¢ ao centro */}
        <motion.svg
          viewBox="262 262 730 730"
          className="h-[84px] w-[84px]"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.6, opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.4, ease }}
        >
          <g fill="none" stroke="#5eead4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={37}>
            <path d="M 815.8 367.9 A 322 322 0 1 0 866.1 835" pathLength={1} className="splash-draw" style={{ animationDelay: "0.05s" }} />
            <path d="M 775.3 421 A 253 253 0 1 0 876 623 L 876 532" pathLength={1} className="splash-draw" style={{ animationDelay: "0.14s" }} />
            <path d="M 805 616 L 876 522 L 947 616" pathLength={1} className="splash-draw" style={{ animationDelay: "0.5s", animationDuration: "0.28s" }} />
            {/* o ¢ desenha-se como os outros traços e os risquinhos aparecem a seguir */}
            <g strokeWidth={33}>
              <path
                d="M 668.6 590.2 A 52 52 0 1 0 668.6 659.8"
                pathLength={1}
                className="splash-draw"
                style={{ animationDelay: "0.3s", animationDuration: "0.5s" }}
              />
              <path
                d="M 634 528 L 634 560 M 634 690 L 634 722"
                className="splash-fade"
                style={{ animationDelay: "0.6s" }}
              />
            </g>
          </g>
        </motion.svg>

        <div className="flex text-[36px] font-bold tracking-[-0.02em] text-white">
          <motion.span
            exit={{ x: -120, opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.4, ease }}
          >
            {letters("cent", 0)}
          </motion.span>
          <motion.span
            exit={{ x: 120, opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.4, ease }}
            className="text-[#5eead4]"
          >
            {letters("flow", 4)}
          </motion.span>
        </div>
      </div>
    </motion.div>
  );
}
