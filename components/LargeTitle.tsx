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
  /** Ao centro da barra de cima, sempre visível (o nome da app no Início) */
  center?: ReactNode;
  /** Botão à direita, alinhado com o título grande */
  accessory?: ReactNode;
  /** Torna o título num botão (ex.: escolher o mês) */
  onTitle?: () => void;
};

/**
 * Título grande do iOS. Os botões de cima (e o vidro atrás deles ao fazer scroll) vivem fora
 * do scroll da página, por isso ficam no sítio quando a lista estica (o "elástico" do iOS).
 */
export default function LargeTitle({ title, subtitle, eyebrow, leading, trailing, center, accessory, onTitle }: Props) {
  const hasBar = Boolean(leading || trailing || center);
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
              className={`glass-top pointer-events-none absolute inset-x-0 top-0 ${hasBar ? "-bottom-3" : "bottom-0"}`}
            />
            {hasBar && (
              <div className="relative mx-auto flex h-11 max-w-md items-center justify-between px-4">
                {center && <div className="pointer-events-none absolute inset-x-0 flex justify-center">{center}</div>}
                <div className="relative">{leading}</div>
                <div className="relative">{trailing}</div>
              </div>
            )}
          </div>,
          bar,
        )}

      {/* com o nome ao centro da barra, mais 8 px de espaço até à saudação */}
      <header
        className={center ? "pt-[calc(env(safe-area-inset-top)+2.75rem+8px)]" : "pt-[calc(env(safe-area-inset-top)+2.75rem)]"}
      >
        {/* data-tour: o tutorial destaca só o mês e o ano (sem a saudação nem a roda dentada) */}
        {/* o contorno do tutorial nunca sobe acima do fim da saudação */}
        {eyebrow && <div data-tour-edge>{eyebrow}</div>}
        <div className="flex items-center justify-between gap-3">
          {onTitle ? (
            <button onClick={onTitle} data-tour="title" className="press flex min-w-0 items-center gap-1.5 text-start">
              {heading}
            </button>
          ) : (
            <div data-tour="title" className="flex min-w-0">
              {heading}
            </div>
          )}
          {accessory && <div className="shrink-0">{accessory}</div>}
        </div>
        {subtitle && (
          <p data-tour="title" className="w-fit max-w-full text-[15px] text-ink-3">
            {subtitle}
          </p>
        )}
      </header>
    </>
  );
}
