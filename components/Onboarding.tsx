"use client";

import { CaretDown, ChartPieSlice, Globe, LockSimple, Plus, type Icon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LogoMark } from "@/components/Logo";
import { BackButton } from "@/components/NavButtons";
import { PAGE_MS, type PageRole } from "@/components/Page";
import { noFlash } from "@/components/motion";
import { LANGUAGES, language, t } from "@/lib/i18n";
import { updateSettings } from "@/lib/store";

type Props = {
  /** O ecrã de abertura já saiu: o conteúdo pode entrar */
  ready: boolean;
  onLanguage: () => void;
  /** Acabou: a seguir vem o tutorial dos blocos do Início */
  onFinish: () => void;
};

const FEATURES: { icon: Icon; title: "onboarding.addTitle" | "onboarding.monthTitle" | "onboarding.privateTitle"; text: "onboarding.addText" | "onboarding.monthText" | "onboarding.privateText" }[] = [
  { icon: Plus, title: "onboarding.addTitle", text: "onboarding.addText" },
  { icon: ChartPieSlice, title: "onboarding.monthTitle", text: "onboarding.monthText" },
  { icon: LockSimple, title: "onboarding.privateTitle", text: "onboarding.privateText" },
];

/** Entrada em cascata (o .fade-up usa 30 ms por passo: aqui 75 ms) */
const stagger = (i: number) => ({ "--i": i * 2.5 }) as CSSProperties;

/**
 * Os dois passos são páginas como as da app, com as mesmas animações CSS (globals.css): o nome
 * entra pela direita por cima e as boas-vindas recuam e escurecem; ao voltar, o contrário.
 */
type Roles = { welcome: PageRole; name: PageRole | null };
const Z: Partial<Record<PageRole, number>> = { covered: 0, "push-under": 1, "pop-in": 1, top: 2, "push-in": 2, "pop-out": 3 };

function StepPage({ role, children }: { role: PageRole; children: ReactNode }) {
  const active = role === "top" || role === "push-in" || role === "pop-in";
  return (
    <div className={`page page-${role}`} style={{ zIndex: Z[role] }} inert={!active} aria-hidden={!active}>
      <div className="page-scroll">{children}</div>
    </div>
  );
}

/** Primeira abertura: o que a app faz e o nome para a saudação (só aparece uma vez) */
export default function Onboarding({ ready, onLanguage, onFinish }: Props) {
  const [roles, setRoles] = useState<Roles>({ welcome: "top", name: null });
  const moving = useRef(false);
  const [name, setName] = useState("");
  const current = LANGUAGES.find((l) => l.code === language());

  function go(to: "welcome" | "name") {
    if (moving.current) return;
    moving.current = true;
    const forward = to === "name";
    setRoles(forward ? { welcome: "push-under", name: "push-in" } : { welcome: "pop-in", name: "pop-out" });
    // no fim da animação ficam só os papéis normais (as animações acabam no estado normal: sem piscar)
    window.setTimeout(() => {
      moving.current = false;
      setRoles(forward ? { welcome: "covered", name: "top" } : { welcome: "top", name: null });
    }, PAGE_MS + 60);
  }

  function finish(withName: boolean) {
    const trimmed = name.trim();
    updateSettings({ onboarded: true, ...(withName && trimmed ? { name: trimmed } : {}) });
    onFinish();
  }

  return (
    <motion.div
      {...noFlash}
      role="dialog"
      aria-modal="true"
      aria-label={t("onboarding.welcome")}
      className="fixed inset-0 z-[45] bg-[var(--bg)]"
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {ready && (
        <>
          <StepPage role={roles.welcome}>
            <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+0.75rem)]">
              <div className="flex justify-end">
                <button
                  onClick={onLanguage}
                  aria-label={t("settings.language")}
                  className="press fade-up flex items-center gap-1.5 rounded-full bg-fill px-3 py-1.5 text-[15px] font-medium"
                >
                  <Globe size={16} weight="bold" className="text-accent" />
                  {current?.native}
                  <CaretDown size={12} weight="bold" className="text-ink-3" />
                </button>
              </div>

              <div className="mt-10 flex flex-col items-center text-center">
                <svg viewBox="0 0 100 100" className="h-[72px] w-[72px] overflow-visible" aria-hidden>
                  <LogoMark draw delay={0.05} />
                </svg>
                <h1 className="fade-up mt-6 text-[32px] font-bold leading-tight tracking-[-0.01em]" style={stagger(1)}>
                  {t("onboarding.welcome")}
                </h1>
                <p lang="en" className="elegant fade-up mt-1 text-[21px] text-ink-2" style={stagger(2)}>
                  know where every cent goes
                </p>
              </div>

              <ul className="mt-10 space-y-6">
                {FEATURES.map(({ icon: Glyph, title, text }, i) => (
                  <li key={title} className="fade-up flex items-start gap-4" style={stagger(3 + i)}>
                    <Glyph size={30} weight="fill" className="mt-0.5 shrink-0 text-accent" />
                    <span>
                      <span className="block text-[17px] font-semibold">{t(title)}</span>
                      <span className="block text-[15px] leading-snug text-ink-3">{t(text)}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex-1" />
              <button
                onClick={() => go("name")}
                className="press fade-up mt-10 h-[52px] w-full rounded-full bg-accent text-[17px] font-semibold text-on-accent"
                style={stagger(6)}
              >
                {t("common.continue")}
              </button>
            </div>
          </StepPage>
          {roles.name && (
            <StepPage role={roles.name}>
              <div className="mx-auto flex w-full max-w-md flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
                <div className="h-9">
                  <BackButton onClick={() => go("welcome")} />
                </div>
                <h1 className="mt-8 text-center text-[28px] font-bold leading-tight">{t("onboarding.nameTitle")}</h1>
                <p className="mt-2 text-center text-[15px] text-ink-3">{t("onboarding.nameText")}</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) finish(true);
                  }}
                  className="mt-8"
                >
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    autoComplete="given-name"
                    autoCapitalize="words"
                    enterKeyHint="go"
                    placeholder={t("name.placeholder")}
                    aria-label={t("name.placeholder")}
                    className="w-full rounded-[16px] bg-s1 px-4 py-4 text-center text-[22px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
                  />
                  <button
                    type="submit"
                    disabled={!name.trim()}
                    className="press mt-4 h-[52px] w-full rounded-full bg-accent text-[17px] font-semibold text-on-accent disabled:opacity-35"
                  >
                    {t("onboarding.start")}
                  </button>
                </form>
                <button onClick={() => finish(false)} className="mt-3 py-2 text-[17px] text-accent">
                  {t("onboarding.skip")}
                </button>
              </div>
            </StepPage>
          )}
        </>
      )}
    </motion.div>
  );
}
