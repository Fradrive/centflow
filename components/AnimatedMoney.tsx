"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { formatMoney } from "@/lib/money";

type Props = {
  cents: number;
  className?: string;
};

/** Valor em euros que conta até ao número novo sempre que muda */
export default function AnimatedMoney({ cents, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = cents;
      node.textContent = formatMoney(cents);
      return;
    }
    const controls = animate(shown.current, cents, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        shown.current = v;
        node.textContent = formatMoney(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [cents]);

  return (
    <span ref={ref} aria-label={formatMoney(cents)} className={className}>
      {formatMoney(0)}
    </span>
  );
}
