"use client";

import {
  Bell,
  CaretRight,
  ChatCircleText,
  CloudArrowUp,
  CurrencyEur,
  Heart,
  Info,
  Moon,
  Question,
  Star,
  Translate,
  Trash,
  type Icon,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { BackButton } from "@/components/NavButtons";
import LargeTitle from "@/components/LargeTitle";
import SettingIcon from "@/components/TintIcon";
import { CURRENCIES } from "@/lib/money";
import { updateSettings } from "@/lib/store";
import type { Settings as SettingsData, Theme } from "@/lib/types";

type Props = {
  settings: SettingsData;
  onBack: () => void;
  onCurrency: () => void;
  onBackup: () => void;
  onClearData: () => void;
};

const THEMES: { id: Theme; label: string }[] = [
  { id: "system", label: "Sistema" },
  { id: "dark", label: "Escuro" },
  { id: "light", label: "Claro" },
];

function Row({ icon, color, label, value, onClick, children }: { icon: Icon; color: string; label: string; value?: string; onClick?: () => void; children?: ReactNode }) {
  const inner = (
    <>
      <SettingIcon icon={icon} color={color} />
      <span className="min-w-0 flex-1 text-[17px]">{label}</span>
      {children}
      {value && <span className="text-[17px] text-ink-3">{value}</span>}
      {onClick && <CaretRight size={14} weight="bold" className="shrink-0 text-ink-4" />}
    </>
  );
  const cls =
    "relative flex w-full items-center gap-3 px-4 py-2.5 text-left after:absolute after:bottom-0 after:left-[58px] after:right-0 after:h-px after:bg-sep last:after:hidden";
  return onClick ? (
    <button onClick={onClick} className={`${cls} active:bg-s2`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      {title && <h2 className="mb-1.5 px-4 text-[13px] uppercase tracking-[0.04em] text-ink-3">{title}</h2>}
      <div className="overflow-hidden rounded-[14px] bg-s1">{children}</div>
    </section>
  );
}

const SOON = "Em breve";

export default function Settings({ settings, onBack, onCurrency, onBackup, onClearData }: Props) {
  const currency = CURRENCIES.find((c) => c.code === settings.currency);

  return (
    <>
      <LargeTitle
        title="Definições"
        leading={
          <BackButton onClick={onBack} />
        }
      />

      <Group title="Aparência">
        <div className="px-4 py-3">
          <div className="mb-3 flex items-center gap-3">
            <SettingIcon icon={Moon} color="#5e5ce6" />
            <span className="text-[17px]">Tema</span>
          </div>
          <div className="relative grid grid-cols-3 rounded-[10px] bg-fill p-[2px]">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => updateSettings({ theme: t.id })} className="relative h-8 text-[14px] font-medium">
                {settings.theme === t.id && (
                  <motion.span
                    layoutId="theme-selected"
                    className="absolute inset-0 rounded-[8px] bg-s3 shadow-[0_3px_8px_rgba(0,0,0,0.12)]"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title="Geral">
        <Row icon={CurrencyEur} color="#30d158" label="Moeda" value={currency?.code ?? settings.currency} onClick={onCurrency} />
        <Row icon={Bell} color="#ff453a" label="Notificações" value={SOON} />
        <Row icon={Translate} color="#0a84ff" label="Idioma" value={SOON} />
      </Group>

      <Group title="Dados">
        <Row icon={CloudArrowUp} color="#64d2ff" label="Cópia de segurança" value="Diária · 4h" onClick={onBackup} />
        <Row icon={Trash} color="#8e8e93" label="Apagar dados" onClick={onClearData} />
      </Group>

      <Group title="Suporte">
        <Row icon={Question} color="#bf5af2" label="Ajuda e FAQ" value={SOON} />
        <Row icon={ChatCircleText} color="#ff9f0a" label="Enviar feedback" value={SOON} />
        <Row icon={Star} color="#ffd60a" label="Avaliar a app" value={SOON} />
        <Row icon={Heart} color="#ff375f" label="Mostrar apoio" value={SOON} />
      </Group>

      <Group title="Sobre">
        <Row icon={Info} color="#8e8e93" label="Versão" value="0.1.0" />
      </Group>


      <p className="mt-6 text-center text-[13px] text-ink-3">
        centflow · know where every cent goes
      </p>
    </>
  );
}
