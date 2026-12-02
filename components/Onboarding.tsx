"use client";

import { CaretDown, ChartPieSlice, Globe, LockSimple, Plus, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { LogoMark } from "@/components/Logo";
import { BackButton } from "@/components/NavButtons";
import { noFlash } from "@/components/motion";
import { LANGUAGES, isRTL, language, t } from "@/lib/i18n";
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
 * Como as páginas da app: o passo seguinte entra por cima, a deslizar da direita, e o de trás
 * recua um pouco; ao voltar é o contrário. Sem transparências (os dois textos não se misturam).
 */
type Move = { forward: boolean; side: number };
const stepVariants = {
  enter: ({ forward, side }: Move) => ({ x: `${(forward ? 100 : -30) * side}%`, zIndex: forward ? 2 : 1 }),
  center: { x: "0%" },
  exit: ({ forward, side }: Move) => ({ x: `${(forward ? -30 : 100) * side}%`, zIndex: forward ? 1 : 2 }),
};
const stepTransition = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const;

/** Primeira abertura: o que a app faz e o nome para a saudação (só aparece uma vez) */
export default function Onboarding({ ready, onLanguage, onFinish }: Props) {
  const [step, setStep] = useState<"welcome" | "name">("welcome");
  const [name, setName] = useState("");
  const current = LANGUAGES.find((l) => l.code === language());
  const move: Move = { forward: step === "name", side: isRTL() ? -1 : 1 };
  const input = useRef<HTMLInputElement>(null);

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
      className="fixed inset-0 z-[45] overflow-y-auto overflow-x-hidden overscroll-contain bg-[var(--bg)]"
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {ready && (
        <AnimatePresence mode="popLayout" initial={false} custom={move}>
          {step === "welcome" ? (
            <motion.div
              key="welcome"
              {...noFlash}
              custom={move}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={stepTransition}
              className="flex min-h-full w-full bg-[var(--bg)]"
            >
              <div className="mx-auto flex w-full max-w-md flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+0.75rem)]">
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
                  onClick={() => {
                    // o teclado abre no mesmo toque (no iPhone só abre assim), sem a página saltar
                    flushSync(() => setStep("name"));
                    input.current?.focus({ preventScroll: true });
                  }}
                  className="press fade-up mt-10 h-[52px] w-full rounded-full bg-accent text-[17px] font-semibold text-on-accent"
                  style={stagger(6)}
                >
                  {t("common.continue")}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="name"
              {...noFlash}
              custom={move}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={stepTransition}
              className="flex min-h-full w-full bg-[var(--bg)]"
            >
              <div className="mx-auto flex w-full max-w-md flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
                <div className="h-9">
                  <BackButton onClick={() => setStep("welcome")} />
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
                    ref={input}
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
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </motion.div>
  );
}
