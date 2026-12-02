"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { noFlash } from "@/components/motion";
import { playSound } from "@/lib/feedback";
import { t, type Key } from "@/lib/i18n";

type Step = {
  /** data-tour do elemento a destacar (na página aberta ou na barra de baixo) */
  target: string;
  title: Key;
  text: Key;
  round?: boolean;
};

/** Os blocos do Início, de cima para baixo, e depois os botões principais */
const STEPS: Step[] = [
  { target: "title", title: "tour.titleTitle", text: "tour.titleText" },
  { target: "total", title: "tour.totalTitle", text: "tour.totalText" },
  { target: "charts", title: "tour.chartsTitle", text: "tour.chartsText" },
  { target: "recent", title: "tour.recentTitle", text: "tour.recentText" },
  { target: "categories", title: "tour.categoriesTitle", text: "tour.categoriesText" },
  { target: "summary", title: "tour.summaryTitle", text: "tour.summaryText" },
  { target: "add", title: "tour.addTitle", text: "tour.addText", round: true },
  { target: "entries", title: "tour.entriesTitle", text: "tour.entriesText" },
  { target: "settings", title: "tour.settingsTitle", text: "tour.settingsText", round: true },
];

const PAD = 8;
const GAP = 14;
const DURATION = 520;

type Box = { top: number; left: number; width: number; height: number; radius: number };
type Shown = { box: Box; card: number; below: boolean };

const lerp = (a: number, b: number, e: number) => a + (b - a) * e;
// arranca e para devagar: o scroll, o recorte e o cartão andam juntos
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** Onde acaba (em cima ou em baixo) a tinta das letras de um elemento de uma só linha */
function ink(el: Element, side: "top" | "bottom") {
  const cs = getComputedStyle(el);
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return NaN;
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(el.textContent ?? "");
  const r = el.getBoundingClientRect();
  const line = parseFloat(cs.lineHeight) || r.height;
  // linha base: o espaço a mais da altura de linha fica metade em cima e metade em baixo (como no CSS)
  const base = r.top + (line - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
  return side === "top" ? base - m.actualBoundingBoxAscent : base + m.actualBoundingBoxDescent;
}

/** Recorte à volta de todos os elementos do passo (no ecrã, com o scroll de agora) */
function measure(step: Step, els: HTMLElement[]): Box {
  if (!els.length) return { top: innerHeight / 2, left: innerWidth / 2, width: 0, height: 0, radius: 0 };
  // sem o deslize de entrada dos blocos (Reveal): o recorte vai logo para onde o bloco pára
  const rects = els.map((e) => {
    const r = e.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(getComputedStyle(e).transform);
    return { top: r.top - m.m42, left: r.left - m.m41, right: r.right - m.m41, bottom: r.bottom - m.m42 };
  });
  const r = {
    top: Math.min(...rects.map((x) => x.top)),
    left: Math.min(...rects.map((x) => x.left)),
    right: Math.max(...rects.map((x) => x.right)),
    bottom: Math.max(...rects.map((x) => x.bottom)),
  };
  let top = r.top - PAD;
  if (step.target === "title") {
    // a saudação está colada por cima: o contorno passa a meio do espaço entre as letras dela e as do mês
    const greeting = els[0].closest("header")?.querySelector("[data-tour-edge] p");
    const title = els[0].querySelector("h1");
    if (greeting && title) {
      const middle = (ink(greeting, "bottom") + ink(title, "top")) / 2;
      // o contorno tem 2 px por fora do recorte: o meio dele fica no meio do espaço
      if (Number.isFinite(middle)) top = Math.min(Math.max(middle + 1, r.top - PAD), r.top + PAD);
    }
  }
  const width = r.right - r.left + PAD * 2;
  const height = r.bottom + PAD - top;
  return { top, left: r.left - PAD, width, height, radius: step.round ? Math.min(width, height) / 2 : 24 };
}

/** Zona do ecrã onde o cartão pode estar (fora da barra de estado e da barra deslizante do iPhone) */
function screen() {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const area = { top: (parseFloat(cs.paddingTop) || 0) + 12, bottom: innerHeight - (parseFloat(cs.paddingBottom) || 0) - 12 };
  probe.remove();
  return area;
}

/**
 * Cartão por baixo do recorte; se o recorte estiver na metade de baixo, por cima. Se não couber
 * desse lado vai para o outro, e nunca sai do ecrã (os botões ficam sempre à mão).
 */
function place(box: Box, cardHeight: number) {
  const area = screen();
  const fitsBelow = box.top + box.height + GAP + cardHeight <= area.bottom;
  const fitsAbove = box.top - GAP - cardHeight >= area.top;
  let below = box.top + box.height / 2 < innerHeight * 0.55;
  if (below && !fitsBelow && fitsAbove) below = false;
  else if (!below && !fitsAbove && fitsBelow) below = true;
  const top = below ? box.top + box.height + GAP : box.top - GAP - cardHeight;
  return { below, card: Math.min(Math.max(top, area.top), area.bottom - cardHeight) };
}

/**
 * Tutorial do Início: escurece o ecrã, recorta o bloco em foco e explica-o num cartão.
 * Entre passos, o scroll, o recorte e o cartão mexem-se juntos na mesma animação.
 */
export default function Tour({ onDone, onStep }: { onDone: () => void; onStep?: (target: string) => void }) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const shown = useRef<Shown | null>(null);

  // antes de pintar, para o primeiro passo já aparecer no sítio certo
  useLayoutEffect(() => {
    const ringEl = ring.current;
    const cardEl = card.current;
    if (!ringEl || !cardEl) return;

    // vários elementos com o mesmo data-tour (mês + ano) ficam num só recorte
    let els = [...document.querySelectorAll<HTMLElement>(`.page-top [data-tour="${step.target}"]`)];
    if (!els.length) els = [...document.querySelectorAll<HTMLElement>(`nav [data-tour="${step.target}"]`)];
    const scroller = els[0]?.closest<HTMLElement>(".page-scroll") ?? null;

    // scroll final: o bloco fica a um quinto da altura do ecrã; se for alto, sobe o que for
    // preciso para o cartão caber por baixo dele
    const now = measure(step, els);
    const s0 = scroller?.scrollTop ?? 0;
    let s1 = s0;
    if (scroller) {
      const area = screen();
      const space = now.height + GAP + cardEl.offsetHeight;
      const top = Math.max(area.top, Math.min(innerHeight * 0.2, area.bottom - space));
      s1 = Math.min(Math.max(0, s0 + now.top - top), scroller.scrollHeight - scroller.clientHeight);
    }

    // onde o recorte acaba, já com o scroll final (os blocos sobem com a página; a barra de baixo não)
    const to: Box = { ...now, top: now.top - (s1 - s0) };
    const end = place(to, cardEl.offsetHeight);
    const from = shown.current;

    // guarda o que está no ecrã: se carregarem em Seguinte a meio, parte daqui
    const paint = (box: Box, top: number, opacity: number, below: boolean) => {
      shown.current = { box, card: top, below };
      Object.assign(ringEl.style, {
        top: `${box.top}px`,
        left: `${box.left}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        borderRadius: `${box.radius}px`,
      });
      cardEl.style.top = `${top}px`;
      cardEl.style.opacity = String(opacity);
    };

    let frame = 0;
    // no fim, segue o bloco uns instantes (se ainda mudar de tamanho) e quando o ecrã muda
    const settle = () => {
      const box = measure(step, els);
      const spot = place(box, cardEl.offsetHeight);
      paint(box, spot.card, 1, spot.below);
    };
    let until = 0;
    const follow = (time: number) => {
      settle();
      if (time < until) frame = requestAnimationFrame(follow);
    };
    const finish = () => {
      until = performance.now() + 400;
      frame = requestAnimationFrame(follow);
    };

    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scroller?.scrollTo({ top: s1, behavior: "instant" });
      settle();
      finish();
    } else {
      // se o cartão troca de lado, desaparece a meio do caminho e volta já do outro lado
      const flip = from.below !== end.below;
      const start = performance.now();
      const tick = (time: number) => {
        const p = Math.min(1, Math.max(0, (time - start) / DURATION));
        const e = ease(p);
        if (scroller) scroller.scrollTop = lerp(s0, s1, e);
        const box: Box = {
          top: lerp(from.box.top, to.top, e),
          left: lerp(from.box.left, to.left, e),
          width: lerp(from.box.width, to.width, e),
          height: lerp(from.box.height, to.height, e),
          radius: lerp(from.box.radius, to.radius, e),
        };
        if (flip) paint(box, p < 0.5 ? from.card : end.card, Math.abs(1 - 2 * p), p < 0.5 ? from.below : end.below);
        else paint(box, lerp(from.card, end.card, e), 1, end.below);
        if (p < 1) frame = requestAnimationFrame(tick);
        else finish();
      };
      frame = requestAnimationFrame(tick);
    }

    const onResize = () => settle();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [step]);

  function next() {
    playSound("tap");
    if (last) return onDone();
    // no mesmo render que o passo novo, para o bloco já estar com o tamanho final ao medir
    setIndex(index + 1);
    onStep?.(STEPS[index + 1].target);
  }

  return (
    <motion.div
      {...noFlash}
      className="fixed inset-0 z-[46]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-label={t(step.title)}
    >
      {/* o recorte: a sombra enorme escurece tudo à volta do bloco (a posição é escrita no efeito) */}
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed"
        style={{
          boxShadow:
            "0 0 0 2px color-mix(in srgb, var(--accent) 55%, transparent), 0 0 0 200vmax rgba(0, 0, 0, 0.68)",
        }}
      />

      <div
        ref={card}
        className="fixed inset-x-4 top-0 mx-auto max-w-[400px] rounded-[22px] bg-s2 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
      >
        <div key={index} className="fade-up">
          <p className="tnum text-[13px] text-ink-3">{t("tour.step", { n: index + 1, total: STEPS.length })}</p>
          <h2 className="mt-0.5 text-[19px] font-semibold">{t(step.title)}</h2>
          <p className="mt-1 text-[15px] leading-snug text-ink-2">{t(step.text)}</p>
        </div>
        <div className="mt-4 flex items-center justify-between">
          {last ? (
            <span />
          ) : (
            <button onClick={onDone} className="px-1 py-1 text-[16px] text-ink-3">
              {t("tour.skip")}
            </button>
          )}
          <button
            onClick={next}
            className="press h-10 rounded-full bg-accent px-5 text-[16px] font-semibold text-on-accent"
          >
            {last ? t("tour.done") : t("tour.next")}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
