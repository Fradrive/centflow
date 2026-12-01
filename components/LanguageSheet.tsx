"use client";

import { Check } from "@phosphor-icons/react";
import Sheet from "@/components/Sheet";
import { LANGUAGES, languageName, t } from "@/lib/i18n";
import { updateSettings } from "@/lib/store";

type Props = {
  value: string;
  onClose: () => void;
};

/** Idiomas como no iPhone: o nome na própria língua e, por baixo, na língua atual */
export default function LanguageSheet({ value, onClose }: Props) {
  return (
    <Sheet label={t("language.title")} onClose={onClose} detents>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 className="mb-4 text-center text-[17px] font-semibold">{t("language.title")}</h2>
        <ul className="overflow-hidden rounded-[14px] bg-s2">
          {LANGUAGES.map((l) => (
            <li
              key={l.code}
              className="relative after:absolute after:bottom-0 after:start-4 after:end-0 after:h-px after:bg-sep last:after:hidden"
            >
              <button
                onClick={() => {
                  updateSettings({ language: l.code });
                  onClose();
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-start active:bg-s3"
              >
                <span className="min-w-0 flex-1">
                  <span lang={l.code} dir={l.rtl ? "rtl" : "ltr"} className="block truncate text-[17px]">
                    {l.native}
                  </span>
                  <span className="block truncate text-[13px] text-ink-3">{languageName(l.code)}</span>
                </span>
                <span className="w-5">{l.code === value && <Check size={18} weight="bold" className="text-accent" />}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}
