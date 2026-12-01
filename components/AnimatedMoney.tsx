"use client";

import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useIntroDone } from "@/components/intro";
import { formatMoney } from "@/lib/money";

type Props = {
  cents: number;
  className?: string;
  /** Duração da primeira contagem, a partir de 0 (os números do Início ao abrir a app) */
  firstDuration?: number;
};

/** Valor que conta até ao número novo sempre que muda (e se refaz ao mudar de idioma ou moeda) */
export default function AnimatedMoney({ cents, className, firstDuration = 0.8 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const counted = useRef(false);
  // o texto é escrito no efeito; o React nunca o reescreve (senão voltava a 0)
  const [initial] = useState(() => formatMoney(0));
  const label = formatMoney(cents);
  // a primeira contagem só começa quando o ecrã de abertura sai
  const intro = useIntroDone();

  useEffect(() => {
    const node = ref.current;
    if (!node || !intro) return;
    if (shown.current === cents || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = cents;
      node.textContent = label;
      return;
    }
    const duration = counted.current ? 0.8 : firstDuration;
    counted.current = true;
    const controls = animate(shown.current, cents, {
      duration,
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
  }, [cents, label, intro, firstDuration]);

  return (
    <span ref={ref} aria-label={label} className={className}>
      {initial}
    </span>
  );
}
