"use client";

import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type UIEvent } from "react";
import { noFlash } from "@/components/motion";

type Props = {
  label: string;
  onClose: () => void;
  /**
   * Alturas fixas como as folhas do iPhone: abre a meio ecrã e passa a quase ecrã inteiro
   * ao puxar a pega para cima ou ao fazer scroll na lista (para listas compridas).
   */
  detents?: boolean;
  children: ReactNode;
};

const spring = { type: "spring", stiffness: 480, damping: 42, mass: 0.8 } as const;

/** Folha que sobe de baixo, ao estilo iOS; fecha a arrastar a pega para baixo */
export default function Sheet({ label, onClose, detents = false, children }: Props) {
  const drag = useDragControls();
  const closeRef = useRef(onClose);
  // posição da folha a meio ecrã: 40% da altura escondida em baixo
  const [medium] = useState(() => (detents ? Math.round(window.innerHeight * 0.4) : 0));
  const [bottom] = useState(() => (detents ? window.innerHeight : 0));
  const y = useMotionValue(bottom);
  const detent = useRef<"medium" | "large">("medium");

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    // com alturas fixas, a folha entra até meio ecrã
    const entry = detents ? animate(y, medium, spring) : undefined;
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      entry?.stop();
    };
  }, [detents, medium, y]);

  function snap(to: "medium" | "large") {
    detent.current = to;
    animate(y, to === "large" ? 0 : medium, spring);
  }

  const panel = detents
    ? {
        style: { y, height: "94dvh" },
        exit: { y: "100%" },
        transition: spring,
        dragConstraints: { top: 0, bottom },
        dragElastic: { top: 0.05, bottom: 0 },
        dragMomentum: false,
        onScroll: (e: UIEvent<HTMLDivElement>) => {
          if (detent.current === "medium" && e.currentTarget.scrollTop > 0) snap("large");
        },
        onDragEnd: (_: unknown, info: { velocity: { y: number } }) => {
          const pos = y.get();
          const v = info.velocity.y;
          if (pos > medium + 90 || (v > 900 && pos > medium * 0.5)) onClose();
          else if (v < -400 || pos < medium / 2) snap("large");
          else snap("medium");
        },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
        transition: spring,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0.05, bottom: 0.6 },
        onDragEnd: (_: unknown, info: { offset: { y: number }; velocity: { y: number } }) => {
          if (info.offset.y > 110 || info.velocity.y > 700) onClose();
        },
      };

  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 flex items-end justify-center">
      <motion.div
        {...noFlash}
        className="absolute inset-0 bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      />
      <motion.div
        {...noFlash}
        {...panel}
        className="relative max-h-[94dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[32px] bg-s1 shadow-[0_-12px_40px_rgba(0,0,0,0.5)]"
        drag="y"
        dragControls={drag}
        dragListener={false}
      >
        <div onPointerDown={(e) => drag.start(e)} className="flex cursor-grab touch-none justify-center pb-2 pt-2.5">
          <span className="h-[5px] w-9 rounded-full bg-ink-4" />
        </div>
        {children}
      </motion.div>
    </div>
  );
}
