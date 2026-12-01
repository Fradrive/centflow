"use client";

import { useState } from "react";
import Sheet from "@/components/Sheet";
import { t } from "@/lib/i18n";
import { updateSettings } from "@/lib/store";

type Props = {
  value: string;
  onClose: () => void;
};

/** Mudar o nome da saudação (vazio = só "Boa noite") */
export default function NameSheet({ value, onClose }: Props) {
  const [name, setName] = useState(value);

  function save() {
    updateSettings({ name: name.trim() || undefined });
    onClose();
  }

  return (
    <Sheet label={t("name.title")} onClose={onClose}>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={onClose} className="px-1 py-1 text-[17px] text-accent">
            {t("common.cancel")}
          </button>
          <h2 className="text-[17px] font-semibold">{t("name.title")}</h2>
          <button onClick={save} className="px-1 py-1 text-[17px] font-semibold text-accent">
            {t("common.save")}
          </button>
        </div>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
          maxLength={40}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
          placeholder={t("name.placeholder")}
          aria-label={t("name.title")}
          className="w-full rounded-[14px] bg-s2 px-4 py-3.5 text-center text-[17px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
        />
        <p className="mt-2 px-4 text-center text-[13px] text-ink-3">{t("name.hint")}</p>
      </div>
    </Sheet>
  );
}
