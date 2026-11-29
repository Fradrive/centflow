"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";

/** Voltar: só a seta, em verde simples (como a roda dentada) */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      aria-label="Voltar"
      onClick={onClick}
      className="press -ml-2 grid h-9 w-9 place-items-center rounded-full text-accent"
    >
      <CaretLeft size={24} weight="bold" />
    </button>
  );
}

/** "Editar" / "OK" em texto verde simples */
export function EditToggle({ editing, onClick }: { editing: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`press px-1 py-1 text-[17px] text-accent ${editing ? "font-semibold" : ""}`}
    >
      {editing ? "OK" : "Editar"}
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
      <CaretRight size={13} weight="bold" />
    </button>
  );
}
