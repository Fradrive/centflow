"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { noFlash } from "@/components/motion";

/** A altura acompanha o conteúdo com uma mola: a folha cresce e encolhe sem saltos */
export default function AutoHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      {...noFlash}
      initial={false}
      animate={{ height }}
      transition={{ type: "spring", stiffness: 420, damping: 40 }}
      className="overflow-hidden"
    >
      <div ref={inner} className="relative">
        {children}
      </div>
    </motion.div>
  );
}
