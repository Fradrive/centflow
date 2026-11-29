"use client";

import { CaretDown } from "@phosphor-icons/react";
import { motion, useScroll, useTransform } from "motion/react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  /** Botão no canto superior esquerdo (sempre visível) */
  leading?: ReactNode;
  /** Botão no canto superior direito (sempre visível) */
  trailing?: ReactNode;
  /** Botão à direita, alinhado com o título grande */
  accessory?: ReactNode;
  /** Torna o título num botão (ex.: escolher o mês) */
  onTitle?: () => void;
};

/** Título grande do iOS; ao fazer scroll aparece a barra compacta com desfoque */
export default function LargeTitle({ title, subtitle, leading, trailing, accessory, onTitle }: Props) {
  const { scrollY } = useScroll();
  const bar = useTransform(scrollY, [28, 64], [0, 1]);

  const heading = (
    <>
      <h1 className="truncate text-[34px] font-bold leading-[1.15] tracking-[0.01em]">{title}</h1>
      {onTitle && <CaretDown size={20} weight="bold" className="mb-1.5 shrink-0 self-end text-accent" />}
    </>
  );

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)]">
        <motion.div
          style={{ opacity: bar }}
          className="absolute inset-0 border-b border-sep bg-[var(--bar)] backdrop-blur-xl backdrop-saturate-150"
        />
        <div className="relative mx-auto flex h-11 max-w-md items-center justify-between px-4">
          <motion.span
            style={{ opacity: bar }}
            className="pointer-events-none absolute inset-x-0 text-center text-[17px] font-semibold"
          >
            {title}
          </motion.span>
          <div className="relative">{leading}</div>
          <div className="relative">{trailing}</div>
        </div>
      </div>

      <header className="pt-[calc(env(safe-area-inset-top)+2.75rem)]">
        <div className="flex items-center justify-between gap-3">
          {onTitle ? (
            <button onClick={onTitle} className="press flex min-w-0 items-center gap-1.5 text-left">
              {heading}
            </button>
          ) : (
            <div className="flex min-w-0">{heading}</div>
          )}
          {accessory && <div className="shrink-0">{accessory}</div>}
        </div>
        {subtitle && <p className="text-[15px] text-ink-3">{subtitle}</p>}
      </header>
    </>
  );
}
