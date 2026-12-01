"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Papel de uma página na pilha:
 * - top: a que está à vista; covered: tapada por outra (continua montada, com o scroll onde ficou)
 * - push-in/push-under: entra pela direita por cima da anterior, que recua um pouco e escurece
 * - pop-out/pop-in: a de cima sai pela direita e a de baixo volta ao lugar
 * - fade-in/fade-under: troca de separador, a nova aparece por cima da antiga
 */
export type PageRole =
  | "top"
  | "covered"
  | "push-in"
  | "push-under"
  | "pop-out"
  | "pop-in"
  | "fade-in"
  | "fade-under";

/** Duração das transições (igual à do CSS em globals.css) */
export const PAGE_MS = 420;
export const FADE_MS = 200;

type PageContext = {
  /** Contentor que faz scroll (cada página tem o seu, como no iOS) */
  scroller: HTMLDivElement | null;
  /** Sítio da barra de cima (fora do scroll, para não fugir com o "elástico" do iOS) */
  bar: HTMLDivElement | null;
};

const Context = createContext<PageContext>({ scroller: null, bar: null });

export const usePage = () => useContext(Context);

const scrollers = new Map<string, HTMLDivElement>();

/** Leva uma página ao topo (ex.: tocar no separador que já está aberto) */
export function scrollPageToTop(id: string, smooth = true) {
  scrollers.get(id)?.scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
}

const Z: Record<PageRole, number> = {
  covered: 0,
  "push-under": 1,
  "pop-in": 1,
  "fade-under": 1,
  top: 2,
  "push-in": 2,
  "pop-out": 3,
  "fade-in": 3,
};

type Props = {
  id: string;
  role: PageRole;
  children: ReactNode;
};

export default function Page({ id, role, children }: Props) {
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  const value = useMemo(() => ({ scroller, bar }), [scroller, bar]);

  useEffect(() => {
    if (!scroller) return;
    scrollers.set(id, scroller);
    return () => {
      if (scrollers.get(id) === scroller) scrollers.delete(id);
    };
  }, [id, scroller]);

  const active = role === "top" || role === "push-in" || role === "pop-in" || role === "fade-in";

  return (
    <div
      data-page={id}
      className={`page page-${role}`}
      style={{ zIndex: Z[role] }}
      inert={!active}
      aria-hidden={!active}
    >
      <div ref={setScroller} className="page-scroll">
        <div className="mx-auto w-full max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)]">
          <Context.Provider value={value}>{children}</Context.Provider>
        </div>
      </div>
      <div ref={setBar} className="page-bar" />
    </div>
  );
}
