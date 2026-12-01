"use client";

import { CaretLeft, CaretRight, GearSix } from "@phosphor-icons/react";
import { playSound } from "@/lib/feedback";
import { isRTL, t } from "@/lib/i18n";

/** Voltar: só a seta, em verde simples (como a roda dentada) */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      aria-label={t("common.back")}
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      className="press -ms-2 grid h-9 w-9 place-items-center rounded-full text-accent"
    >
      <CaretLeft size={24} weight="bold" mirrored={isRTL()} />
    </button>
  );
}

/** "Editar" / "OK" em texto verde simples */
export function EditToggle({ editing, onClick }: { editing: boolean; onClick: () => void }) {
  return (
    <button
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      className={`press px-1 py-1 text-[17px] text-accent ${editing ? "font-semibold" : ""}`}
    >
      {editing ? t("common.done") : t("common.edit")}
    </button>
  );
}

/** "Ver tudo ›" em texto verde simples */
export function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="press flex items-center gap-1 px-1 py-1 text-[15px] font-semibold text-accent"
    >
      {label}
      <CaretRight size={13} weight="bold" mirrored={isRTL()} />
    </button>
  );
}

/** Roda dentada das definições, alinhada com o título grande */
export function GearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      aria-label={t("home.settings")}
      data-tour="settings"
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      className="press -me-1 grid h-9 w-9 place-items-center rounded-full text-accent"
    >
      <GearSix size={24} weight="regular" />
    </button>
  );
}

/** Seta "›" das linhas que abrem outra coisa (espelhada em árabe) */
export function Chevron({ size = 14, className = "shrink-0 text-ink-4" }: { size?: number; className?: string }) {
  return <CaretRight size={size} weight="bold" mirrored={isRTL()} className={className} />;
}
