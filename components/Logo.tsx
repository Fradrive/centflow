"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * O logo: o ¢ dentro de um círculo, com o mesmo traço de pontas redondas, em verde-água
 * com degradê (claro em cima à esquerda, mais fundo em baixo à direita) e um brilho à volta.
 * Desenho numa caixa de 100 × 100. O ¢ (o "C" aberto a ±42° e os dois traços) fica a 62% dentro do círculo.
 */
export const CENT_ARC = "M 67.43 36.62 A 20 20 0 1 0 67.43 63.38";
/** Traços desenhados a partir do arco para fora (para a animação de desenho) */
export const CENT_TICK_TOP = "M 54.11 25 L 54.11 12.69";
export const CENT_TICK_BOTTOM = "M 54.11 75 L 54.11 87.31";
export const CENT_STROKE = 12.69;
/** Círculo a começar em cima, no sentido dos ponteiros do relógio */
export const RING = "M 50 5 A 45 45 0 1 1 50 95 A 45 45 0 1 1 50 5";
const SCALE = 0.62;
export const LOGO_COLOR = "#5eead4";

/** Traços do logo; com `draw`, desenham-se como no ecrã de abertura */
export function LogoMark({ draw = false, delay = 0 }: { draw?: boolean; delay?: number }) {
  const id = useId().replace(/:/g, "");
  const anim = (start: number, duration?: number) =>
    draw
      ? {
          pathLength: 1,
          className: "splash-draw",
          style: { animationDelay: `${delay + start}s`, ...(duration ? { animationDuration: `${duration}s` } : {}) },
        }
      : {};
  return (
    <>
      <defs>
        <linearGradient id={`${id}-tone`} gradientUnits="userSpaceOnUse" x1="12" y1="10" x2="88" y2="92">
          <stop offset="0" style={{ stopColor: "var(--logo-1, #4af7df)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--logo-2, #14e0c2)" }} />
          <stop offset="1" style={{ stopColor: "var(--logo-3, #009c86)" }} />
        </linearGradient>
        <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g
        fill="none"
        stroke={`url(#${id}-tone)`}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: `var(--logo-glow, url(#${id}-glow))` }}
      >
        <path d={RING} strokeWidth={CENT_STROKE * SCALE} {...anim(0.05, 0.7)} />
        <g transform={`translate(50 50) scale(${SCALE}) translate(-50 -50)`} strokeWidth={CENT_STROKE}>
          <path d={CENT_ARC} {...anim(0.25, 0.5)} />
          <path d={CENT_TICK_TOP} {...anim(0.55, 0.3)} />
          <path d={CENT_TICK_BOTTOM} {...anim(0.55, 0.3)} />
        </g>
      </g>
    </>
  );
}

/**
 * O nome da app no topo do Início, como o Instagram: "cent" na cor do texto e "flow" com o
 * degradê do logo. Quando a app abre, um brilho passa uma vez pelas letras de "flow".
 */
export function Wordmark() {
  return (
    <span dir="ltr" lang="en" className="select-none text-[23px] font-bold leading-none tracking-[-0.03em]">
      cent<span className="wordmark-flow">flow</span>
    </span>
  );
}

/**
 * Assinatura no fundo das Definições: o logo desenha-se quando chega ao ecrã (como na
 * abertura da app), com o nome e a frase da marca por baixo.
 */
export function Signoff() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} dir="ltr" className="mt-12 flex flex-col items-center text-center">
      <svg viewBox="0 0 100 100" className={`h-11 w-11 overflow-visible ${seen ? "" : "invisible"}`} aria-hidden>
        {seen && <LogoMark draw />}
      </svg>
      <p className={`mt-3 transition-opacity duration-700 ${seen ? "opacity-100" : "opacity-0"}`}>
        <Wordmark />
      </p>
      <p
        lang="en"
        className={`elegant mt-1.5 text-[17px] text-ink-3 transition-opacity delay-300 duration-700 ${seen ? "opacity-100" : "opacity-0"}`}
      >
        know where every cent goes
      </p>
    </div>
  );
}
