"use client";

import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";

type Props = {
  cents: number;
  className?: string;
};

/** Valor que conta até ao número novo sempre que muda (e se refaz ao mudar de idioma ou moeda) */
export default function AnimatedMoney({ cents, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  // o texto é escrito no efeito; o React nunca o reescreve (senão voltava a 0)
  const [initial] = useState(() => formatMoney(0));
  const label = formatMoney(cents);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (shown.current === cents || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = cents;
      node.textContent = label;
      return;
    }
    const controls = animate(shown.current, cents, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        shown.current = v;
        node.textContent = formatMoney(Math.round(v));
      },
      onComplete: () => {
        node.textContent = formatMoney(cents);
      },
    });
    return () => controls.stop();
  }, [cents, label]);

  return (
    <span ref={ref} aria-label={label} className={className}>
      {initial}
    </span>
  );
}
