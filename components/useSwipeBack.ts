import { useEffect, useRef } from "react";
import { vibrate } from "@/lib/feedback";

/** Distância da borda onde o gesto pode começar (como no iOS) */
const EDGE = 24;

type Options = {
  /** Há página para onde voltar e nenhuma transição/folha a decorrer */
  enabled: boolean;
  /** data-page da página de cima e da que está por baixo */
  topKey: string;
  underKey: string;
  /** Voltar sem animação (o gesto já fez o movimento) */
  onBack: () => void;
};

/**
 * Deslizar a partir da borda esquerda para voltar, como no iPhone: a página segue o dedo,
 * a de baixo aparece com o efeito de paralaxe e vai clareando; ao largar, acaba de sair
 * (se passou 40% ou foi rápido) ou volta ao sítio. Em árabe é a partir da borda direita.
 */
export function useSwipeBack({ enabled, topKey, underKey, onBack }: Options) {
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });

  useEffect(() => {
    if (!enabled) return;
    const top = document.querySelector<HTMLElement>(`[data-page="${CSS.escape(topKey)}"]`);
    const under = document.querySelector<HTMLElement>(`[data-page="${CSS.escape(underKey)}"]`);
    if (!top || !under) return;
    const rtl = document.documentElement.dir === "rtl";
    const sign = rtl ? -1 : 1;
    let gesture: { x0: number; y0: number; horizontal: boolean | null; dx: number; lastX: number; lastT: number; v: number } | null = null;
    let settling = 0;

    const place = (dx: number) => {
      const w = top.offsetWidth;
      const p = Math.min(Math.max(dx / w, 0), 1);
      top.style.transform = `translate3d(${sign * dx}px, 0, 0)`;
      under.style.transform = `translate3d(${sign * -0.3 * w * (1 - p)}px, 0, 0)`;
      under.style.setProperty("--dim", String(0.16 * (1 - p)));
    };
    const clear = () => {
      for (const el of [top, under]) {
        el.classList.remove("page-swiping", "page-settling", "page-swipe-under");
        el.style.transform = "";
        el.style.removeProperty("--dim");
      }
    };

    const onStart = (e: TouchEvent) => {
      if (settling || e.touches.length !== 1) return;
      const t = e.touches[0];
      const fromEdge = rtl ? window.innerWidth - t.clientX : t.clientX;
      if (fromEdge > EDGE) return;
      gesture = { x0: t.clientX, y0: t.clientY, horizontal: null, dx: 0, lastX: t.clientX, lastT: e.timeStamp, v: 0 };
    };

    const onMove = (e: TouchEvent) => {
      const g = gesture;
      if (!g) return;
      const t = e.touches[0];
      const dx = (t.clientX - g.x0) * sign;
      const dy = t.clientY - g.y0;
      if (g.horizontal === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        g.horizontal = dx > 0 && Math.abs(dx) > Math.abs(dy);
        if (!g.horizontal) {
          gesture = null;
          return;
        }
        top.classList.add("page-swiping");
        // a página para onde se volta fica por cima das outras tapadas (ex.: o outro separador)
        under.classList.add("page-swipe-under");
      }
      e.preventDefault();
      const dt = e.timeStamp - g.lastT;
      if (dt > 0) g.v = ((t.clientX - g.lastX) * sign) / dt;
      g.lastX = t.clientX;
      g.lastT = e.timeStamp;
      g.dx = Math.max(0, dx);
      place(g.dx);
    };

    const onEnd = () => {
      const g = gesture;
      gesture = null;
      if (!g?.horizontal) return;
      const w = top.offsetWidth;
      const commit = g.dx > w * 0.4 || (g.v > 0.35 && g.dx > 24);
      top.classList.add("page-settling");
      under.classList.add("page-settling");
      // o browser tem de ver a posição atual antes da final, para a transição partir daqui
      void top.offsetWidth;
      place(commit ? w : 0);
      settling = window.setTimeout(() => {
        settling = 0;
        if (commit) {
          vibrate();
          back.current();
        } else {
          clear();
        }
      }, 290);
    };

    top.addEventListener("touchstart", onStart, { passive: true });
    top.addEventListener("touchmove", onMove, { passive: false });
    top.addEventListener("touchend", onEnd);
    top.addEventListener("touchcancel", onEnd);
    return () => {
      top.removeEventListener("touchstart", onStart);
      top.removeEventListener("touchmove", onMove);
      top.removeEventListener("touchend", onEnd);
      top.removeEventListener("touchcancel", onEnd);
      clearTimeout(settling);
      clear();
    };
  }, [enabled, topKey, underKey]);
}

/**
 * Tocar na barra de estado do iPhone leva o documento ao topo. O documento fica parado 1px
 * abaixo do topo; quando chega a 0 sem dedo no ecrã, foi a barra de estado: sobe a página aberta.
 */
export function useStatusBarTap(onTap: () => void) {
  const tap = useRef(onTap);
  useEffect(() => {
    tap.current = onTap;
  });

  useEffect(() => {
    let touching = false;
    let timer = 0;
    const editing = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
    };
    const park = () => {
      if (!editing() && window.scrollY !== 1) window.scrollTo({ top: 1, behavior: "instant" });
    };
    const onTouch = (e: TouchEvent) => {
      touching = e.touches.length > 0;
    };
    const onScroll = () => {
      if (window.scrollY > 0) return;
      clearTimeout(timer);
      if (!touching && !editing()) tap.current();
      timer = window.setTimeout(park, 400);
    };
    park();
    window.addEventListener("scroll", onScroll, { passive: true });
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
      window.addEventListener(type, onTouch, { passive: true, capture: true });
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      for (const type of ["touchstart", "touchend", "touchcancel"] as const) {
        window.removeEventListener(type, onTouch, { capture: true });
      }
    };
  }, []);
}
