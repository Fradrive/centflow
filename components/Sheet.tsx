"use client";

import { motion, useDragControls } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  label: string;
  onClose: () => void;
  children: ReactNode;
};

/** Folha que sobe de baixo, ao estilo iOS; fecha a arrastar a pega para baixo */
export default function Sheet({ label, onClose, children }: Props) {
  const drag = useDragControls();
  const closeRef = useRef(onClose);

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
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex items-end justify-center"
    >
      <motion.div
        className="absolute inset-0 bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      />
      <motion.div
        className="relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-[32px] bg-s1 shadow-[0_-12px_40px_rgba(0,0,0,0.5)]"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 480, damping: 42, mass: 0.8 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 700) onClose();
        }}
      >
        <div
          onPointerDown={(e) => drag.start(e)}
          className="flex cursor-grab touch-none justify-center pb-2 pt-2.5"
        >
          <span className="h-[5px] w-9 rounded-full bg-ink-4" />
        </div>
        {children}
      </motion.div>
    </div>
  );
}
