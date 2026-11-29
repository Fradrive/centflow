"use client";

import { Check } from "@phosphor-icons/react";
import Sheet from "@/components/Sheet";
import { CURRENCIES } from "@/lib/money";
import { updateSettings } from "@/lib/store";

type Props = {
  value: string;
  onClose: () => void;
};

export default function CurrencySheet({ value, onClose }: Props) {
  return (
    <Sheet label="Moeda" onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 className="mb-4 text-center text-[17px] font-semibold">Moeda</h2>
        <ul className="overflow-hidden rounded-[14px] bg-s2">
          {CURRENCIES.map((c) => (
            <li key={c.code} className="relative after:absolute after:bottom-0 after:left-4 after:right-0 after:h-px after:bg-sep last:after:hidden">
              <button
                onClick={() => {
                  updateSettings({ currency: c.code });
                  onClose();
                }}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-s3"
              >
                <span className="flex-1 text-[17px]">{c.name}</span>
                <span className="text-[15px] text-ink-3">{c.code}</span>
                <span className="w-5">
                  {c.code === value && <Check size={18} weight="bold" className="text-accent" />}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 px-4 text-[13px] text-ink-3">
          Muda só o símbolo e o formato; os valores já registados não são convertidos.
        </p>
      </div>
    </Sheet>
  );
}
