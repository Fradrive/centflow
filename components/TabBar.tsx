"use client";

import { House, Plus, Receipt, type Icon } from "@phosphor-icons/react";
import HapticTap from "@/components/HapticTap";
import { playSound, vibrate } from "@/lib/feedback";
import { t } from "@/lib/i18n";

export type Tab = "home" | "entries";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
  onAdd: () => void;
};

function TabButton({ active, label, icon: Glyph, onClick, tour }: { active: boolean; label: string; icon: Icon; onClick: () => void; tour?: string }) {
  return (
    <button
      onClick={() => {
        vibrate();
        playSound("tap");
        onClick();
      }}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center pb-1.5 pt-2 text-[10px] font-medium transition-colors duration-200 ${
        active ? "text-accent" : "text-ink-3"
      }`}
    >
      {/* data-tour só no ícone e no nome: o tutorial destaca isto e não a largura toda do botão */}
      <span data-tour={tour} className="flex flex-col items-center gap-0.5">
        <span key={active ? "on" : "off"} className={active ? "pop" : undefined}>
          <Glyph size={26} weight={active ? "fill" : "regular"} />
        </span>
        {label}
      </span>
      <HapticTap />
    </button>
  );
}

/** Início à esquerda, nova despesa ao centro, registos à direita */
export default function TabBar({ tab, onChange, onAdd }: Props) {
  return (
    // sem linha: vidro transparente que se desvanece para cima e deixa ver a lista por baixo
    <nav className="fixed inset-x-0 bottom-0 z-40">
      {/* desfoque progressivo: camadas cada vez mais desfocadas para baixo, sem borda visível */}
      <div aria-hidden className="glass-bottom pointer-events-none absolute inset-x-0 -top-7 bottom-0">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      {/* mais junto ao fundo do ecrã: só uma parte da zona da barra de casa do iPhone fica livre */}
      <div
        className="relative mx-auto flex max-w-md items-center"
        style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) - 14px), 4px)" }}
      >
        <TabButton active={tab === "home"} label={t("tab.home")} icon={House} onClick={() => onChange("home")} />
        <div className="flex flex-1 justify-center">
          <button
            onClick={() => {
              vibrate();
              playSound("tap");
              onAdd();
            }}
            aria-label={t("tab.add")}
            data-tour="add"
            className="press relative grid h-[50px] w-[50px] place-items-center rounded-full bg-accent text-on-accent shadow-[0_6px_18px_rgba(94,234,212,0.28)]"
          >
            <Plus size={26} weight="bold" />
            <HapticTap />
          </button>
        </div>
        <TabButton
          active={tab === "entries"}
          label={t("tab.entries")}
          icon={Receipt}
          tour="entries"
          onClick={() => onChange("entries")}
        />
      </div>
    </nav>
  );
}
