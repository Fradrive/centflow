"use client";

import { Check, MagnifyingGlass, XCircle } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import Sheet from "@/components/Sheet";
import { locale, t } from "@/lib/i18n";
import { COMMON_CURRENCIES, CURRENCY_CODES, currencyName } from "@/lib/money";
import { updateSettings } from "@/lib/store";

type Props = {
  value: string;
  onClose: () => void;
};

/** Para pesquisar sem acentos nem maiúsculas ("dolar" encontra "Dólar") */
const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();

function Section({ title, codes, value, onPick }: { title?: string; codes: { code: string; name: string }[]; value: string; onPick: (code: string) => void }) {
  if (codes.length === 0) return null;
  return (
    <section className="mt-4">
      {title && <h3 className="mb-1.5 px-4 text-[13px] uppercase tracking-[0.04em] text-ink-3">{title}</h3>}
      <ul className="overflow-hidden rounded-[14px] bg-s2">
        {codes.map((c) => (
          <li
            key={c.code}
            className="relative after:absolute after:bottom-0 after:start-4 after:end-0 after:h-px after:bg-sep last:after:hidden"
          >
            <button onClick={() => onPick(c.code)} className="flex w-full items-center gap-3 px-4 py-3 text-start active:bg-s3">
              <span className="min-w-0 flex-1 truncate text-[17px]">{c.name}</span>
              <span className="tnum text-[15px] text-ink-3">{c.code}</span>
              <span className="w-5">{c.code === value && <Check size={18} weight="bold" className="text-accent" />}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Todas as moedas do mundo (ISO 4217), com as mais usadas primeiro e pesquisa */
export default function CurrencySheet({ value, onClose }: Props) {
  const [query, setQuery] = useState("");
  const all = useMemo(
    () =>
      CURRENCY_CODES.map((code) => ({ code, name: currencyName(code) })).sort((a, b) =>
        a.name.localeCompare(b.name, locale()),
      ),
    [],
  );

  const q = fold(query.trim());
  const found = q ? all.filter((c) => fold(c.name).includes(q) || fold(c.code).includes(q)) : [];
  const common = COMMON_CURRENCIES.map((code) => all.find((c) => c.code === code)!).filter(Boolean);
  const rest = all.filter((c) => !COMMON_CURRENCIES.includes(c.code));

  function pick(code: string) {
    updateSettings({ currency: code });
    onClose();
  }

  return (
    <Sheet label={t("currency.title")} onClose={onClose} detents>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 -mx-4 bg-s1 px-4 pb-2">
          <h2 className="mb-3 text-center text-[17px] font-semibold">{t("currency.title")}</h2>
          <label className="flex h-10 items-center gap-2 rounded-[12px] bg-fill px-3 text-ink-3">
            <MagnifyingGlass size={18} weight="bold" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("common.search")}
              aria-label={t("common.search")}
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-3"
            />
            {query && (
              <button aria-label={t("common.cancel")} onClick={() => setQuery("")} className="grid h-6 w-6 place-items-center">
                <XCircle size={18} weight="fill" />
              </button>
            )}
          </label>
        </div>

        {q ? (
          found.length ? (
            <Section codes={found} value={value} onPick={pick} />
          ) : (
            <p className="py-8 text-center text-[15px] text-ink-3">{t("common.noResults")}</p>
          )
        ) : (
          <>
            <Section title={t("currency.common")} codes={common} value={value} onPick={pick} />
            <Section title={t("currency.all")} codes={rest} value={value} onPick={pick} />
          </>
        )}

        <p className="mt-3 px-4 text-[13px] text-ink-3">{t("currency.note")}</p>
      </div>
    </Sheet>
  );
}
