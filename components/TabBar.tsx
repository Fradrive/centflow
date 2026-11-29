"use client";

import { House, Plus, Receipt, type Icon } from "@phosphor-icons/react";

export type Tab = "home" | "entries";

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
  onAdd: () => void;
};

function TabButton({ active, label, icon: Glyph, onClick }: { active: boolean; label: string; icon: Icon; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[10px] font-medium transition-colors duration-200 ${
        active ? "text-accent" : "text-ink-3"
      }`}
    >
      <span key={active ? "on" : "off"} className={active ? "pop" : undefined}>
        <Glyph size={26} weight={active ? "fill" : "regular"} />
      </span>
      {label}
    </button>
  );
}

/** Início à esquerda, nova despesa ao centro, registos à direita */
export default function TabBar({ tab, onChange, onAdd }: Props) {
  return (
    // fundo igual ao da app, sem linha: funde-se com o resto
    <nav
      className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150"
      style={{ background: "color-mix(in srgb, var(--bg) 88%, transparent)" }}
    >
      <div className="mx-auto flex max-w-md items-center">
        <TabButton active={tab === "home"} label="Início" icon={House} onClick={() => onChange("home")} />
        <div className="flex flex-1 justify-center">
          <button
            onClick={onAdd}
            aria-label="Nova despesa"
            className="press grid h-[50px] w-[50px] place-items-center rounded-full bg-accent text-on-accent shadow-[0_6px_18px_rgba(94,234,212,0.28)]"
          >
            <Plus size={26} weight="bold" />
          </button>
        </div>
        <TabButton active={tab === "entries"} label="Registos" icon={Receipt} onClick={() => onChange("entries")} />
      </div>
    </nav>
  );
}
