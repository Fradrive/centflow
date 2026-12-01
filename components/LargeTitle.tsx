"use client";

import { CaretDown } from "@phosphor-icons/react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePage } from "@/components/Page";

type Props = {
  title: string;
  subtitle?: string;
  /** Linha pequena por cima do título (ex.: a saudação) */
  eyebrow?: ReactNode;
  /** Botão no canto superior esquerdo (sempre visível) */
  leading?: ReactNode;
  /** Botão no canto superior direito (sempre visível) */
  trailing?: ReactNode;
  /** Botão à direita, alinhado com o título grande */
  accessory?: ReactNode;
  /** Torna o título num botão (ex.: escolher o mês) */
  onTitle?: () => void;
};

/**
 * Título grande do iOS. Os botões de cima (e o vidro atrás deles ao fazer scroll) vivem fora
 * do scroll da página, por isso ficam no sítio quando a lista estica (o "elástico" do iOS).
 */
export default function LargeTitle({ title, subtitle, eyebrow, leading, trailing, accessory, onTitle }: Props) {
  const { scroller, bar } = usePage();
  const scrollY = useMotionValue(0);
  const shown = useTransform(scrollY, [28, 64], [0, 1]);

  useEffect(() => {
    if (!scroller) return;
    const update = () => scrollY.set(scroller.scrollTop);
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [scroller, scrollY]);

  const heading = (
    <>
      <h1 className="truncate text-[34px] font-bold leading-[1.15] tracking-[0.01em]">{title}</h1>
      {onTitle && <CaretDown size={20} weight="bold" className="mb-1.5 shrink-0 self-end text-accent" />}
    </>
  );

  return (
    <>
      {/*
        Sem barra com o título ao fazer scroll. Só fica vidro atrás da barra de estado (para
        as horas se lerem) e, nas páginas com botões em cima (Voltar, Editar), atrás deles.
      */}
      {bar &&
        createPortal(
          <div className="relative pt-[env(safe-area-inset-top)]">
            <motion.div
              aria-hidden
              style={{ opacity: shown }}
              className={`glass-top pointer-events-none absolute inset-x-0 top-0 ${leading || trailing ? "-bottom-5" : "bottom-0"}`}
            />
            {(leading || trailing) && (
              <div className="relative mx-auto flex h-11 max-w-md items-center justify-between px-4">
                <div className="relative">{leading}</div>
                <div className="relative">{trailing}</div>
              </div>
            )}
          </div>,
          bar,
        )}

      <header className="pt-[calc(env(safe-area-inset-top)+2.75rem)]">
        {eyebrow}
        <div className="flex items-center justify-between gap-3">
          {onTitle ? (
            <button onClick={onTitle} className="press flex min-w-0 items-center gap-1.5 text-start">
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
