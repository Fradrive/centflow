"use client";

import {
  Bell,
  SpeakerHigh,
  ChatCircleText,
  CloudArrowUp,
  Coins,
  CurrencyCny,
  CurrencyDollar,
  CurrencyEur,
  CurrencyGbp,
  CurrencyInr,
  CurrencyJpy,
  CurrencyKrw,
  CurrencyRub,
  Heart,
  Info,
  Moon,
  Question,
  Star,
  Translate,
  Trash,
  User,
  type Icon,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import LargeTitle from "@/components/LargeTitle";
import { Signoff } from "@/components/Logo";
import { BackButton, Chevron } from "@/components/NavButtons";
import Switch from "@/components/Switch";
import SettingIcon from "@/components/TintIcon";
import { playSound } from "@/lib/feedback";
import { LANGUAGES, t } from "@/lib/i18n";
import { updateSettings } from "@/lib/store";
import type { Settings as SettingsData, Theme } from "@/lib/types";

type Props = {
  settings: SettingsData;
  onBack: () => void;
  onName: () => void;
  onLanguage: () => void;
  onCurrency: () => void;
  onBackup: () => void;
  onClearData: () => void;
  onHelp: () => void;
};

const THEMES: Theme[] = ["system", "dark", "light"];

/** Ícone da moeda escolhida (as que não têm símbolo próprio ficam com moedas) */
const CURRENCY_ICONS: Record<string, Icon> = {
  EUR: CurrencyEur,
  USD: CurrencyDollar,
  GBP: CurrencyGbp,
  JPY: CurrencyJpy,
  CNY: CurrencyCny,
  INR: CurrencyInr,
  KRW: CurrencyKrw,
  RUB: CurrencyRub,
};

function Row({ icon, color, label, value, onClick, children }: { icon: Icon; color: string; label: string; value?: string; onClick?: () => void; children?: ReactNode }) {
  const inner = (
    <>
      <SettingIcon icon={icon} color={color} />
      <span className="min-w-0 flex-1 text-[17px]">{label}</span>
      {children}
      {value && <span className="max-w-[45%] truncate text-[17px] text-ink-3">{value}</span>}
      {onClick && <Chevron />}
    </>
  );
  const cls =
    "relative flex w-full items-center gap-3 px-4 py-2.5 text-start after:absolute after:bottom-0 after:start-[58px] after:end-0 after:h-px after:bg-sep last:after:hidden";
  return onClick ? (
    <button
      onClick={() => {
        playSound("tap");
        onClick();
      }}
      className={`${cls} active:bg-s2`}
    >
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

export default function Settings({ settings, onBack, onName, onLanguage, onCurrency, onBackup, onClearData, onHelp }: Props) {
  const language = LANGUAGES.find((l) => l.code === settings.language);
  const soon = t("common.soon");

  return (
    <>
      <LargeTitle title={t("settings.title")} leading={<BackButton onClick={onBack} />} />

      <Group title={t("settings.appearance")}>
        <div className="px-4 py-3">
          <div className="mb-3 flex items-center gap-3">
            <SettingIcon icon={Moon} color="#5e5ce6" />
            <span className="text-[17px]">{t("settings.theme")}</span>
          </div>
          <div className="relative grid grid-cols-3 rounded-[10px] bg-fill p-[2px]">
            {THEMES.map((id) => (
              <button
                key={id}
                onClick={() => {
                  playSound("tap");
                  updateSettings({ theme: id });
                }}
                className="relative h-8 text-[14px] font-medium"
              >
                {settings.theme === id && (
                  <motion.span
                    layoutId="theme-selected"
                    className="absolute inset-0 rounded-[8px] bg-s3 shadow-[0_3px_8px_rgba(0,0,0,0.12)]"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{t(`settings.${id}`)}</span>
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title={t("settings.general")}>
        <Row icon={User} color="#ac8e68" label={t("settings.name")} value={settings.name?.trim() || t("settings.notSet")} onClick={onName} />
        <Row icon={Translate} color="#0a84ff" label={t("settings.language")} value={language?.native} onClick={onLanguage} />
        <Row
          icon={CURRENCY_ICONS[settings.currency] ?? Coins}
          color="#30d158"
          label={t("settings.currency")}
          value={settings.currency}
          onClick={onCurrency}
        />
        <Row icon={SpeakerHigh} color="#ff2d55" label={t("settings.sounds")}>
          <Switch
            checked={settings.sounds !== false}
            onChange={(on) => updateSettings({ sounds: on })}
            label={t("settings.sounds")}
          />
        </Row>
        <Row icon={Bell} color="#ff453a" label={t("settings.notifications")} value={soon} />
      </Group>

      <Group title={t("settings.data")}>
        <Row icon={CloudArrowUp} color="#64d2ff" label={t("settings.backup")} onClick={onBackup} />
        <Row icon={Trash} color="#8e8e93" label={t("settings.deleteData")} onClick={onClearData} />
      </Group>

      <Group title={t("settings.support")}>
        <Row icon={Question} color="#bf5af2" label={t("settings.help")} onClick={onHelp} />
        <Row icon={ChatCircleText} color="#ff9f0a" label={t("settings.feedback")} value={soon} />
        <Row icon={Star} color="#ffd60a" label={t("settings.rate")} value={soon} />
        <Row icon={Heart} color="#ff375f" label={t("settings.tip")} value={soon} />
      </Group>

      <Group title={t("settings.about")}>
        <Row icon={Info} color="#8e8e93" label={t("settings.version")} value="0.1.0" />
      </Group>

      {/* assinatura: o logo desenha-se ao chegar ao fundo; a frase fica sempre em inglês */}
      <Signoff />
    </>
  );
}
