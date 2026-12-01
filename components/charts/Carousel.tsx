"use client";

import { useRef, useState, type ReactNode } from "react";
import { t } from "@/lib/i18n";

const GAP = 12;

type Slide = {
  label: string;
  render: (active: boolean) => ReactNode;
};

/** Carrossel com scroll nativo (inércia do iOS) e pontos de página */
export default function Carousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function stride() {
    const first = track.current?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + GAP : 1;
  }

  function onScroll() {
    const el = track.current;
    if (!el) return;
    // em árabe o scroll horizontal anda para valores negativos
    const i = Math.round(Math.abs(el.scrollLeft) / stride());
    setIndex(Math.min(Math.max(i, 0), slides.length - 1));
  }

  function show(i: number) {
    const el = track.current;
    if (!el) return;
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: sign * i * stride(), behavior: "smooth" });
  }

  return (
    <div>
      <div
        ref={track}
        onScroll={onScroll}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4"
      >
        {slides.map((slide, i) => (
          <section
            key={i}
            aria-label={slide.label}
            className="h-[256px] w-[calc(100%-1.75rem)] shrink-0 snap-start snap-always"
          >
            {slide.render(i === index)}
          </section>
        ))}
      </div>
      <div className="mt-2.5 flex justify-center gap-1">
        {slides.map((slide, i) => (
          <button
            key={i}
            aria-label={t("chart.show", { label: slide.label })}
            aria-current={i === index}
            onClick={() => show(i)}
            className="grid h-5 place-items-center px-0.5"
          >
            <span
              className={`block h-[7px] rounded-full transition-all duration-300 ${
                i === index ? "w-[18px] bg-ink" : "w-[7px] bg-ink-4"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
