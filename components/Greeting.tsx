"use client";

import { useEffect, useState } from "react";
import { t, type Key } from "@/lib/i18n";

/** Manhã das 5h às 12h, tarde até às 19h, noite o resto */
function period(hour: number): Key {
  if (hour >= 5 && hour < 12) return "greet.morning";
  if (hour >= 12 && hour < 19) return "greet.afternoon";
  return "greet.evening";
}

/** Milissegundos até à próxima mudança (5h, 12h ou 19h) */
function msToNextPeriod(now: Date): number {
  const next = new Date(now);
  const h = now.getHours();
  const target = h < 5 ? 5 : h < 12 ? 12 : h < 19 ? 19 : 29;
  next.setHours(target, 0, 1, 0);
  return next.getTime() - now.getTime();
}

/** "Good evening, Francisco": muda sozinha ao longo do dia */
export default function Greeting({ name }: { name?: string }) {
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setHour(new Date().getHours());
        schedule();
      }, msToNextPeriod(new Date()));
    };
    schedule();
    // ao voltar à app (o iPhone suspende os temporizadores em segundo plano)
    const onVisible = () => {
      if (document.visibilityState === "visible") setHour(new Date().getHours());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const greeting = t(period(hour));
  const trimmed = name?.trim();
  return (
    <p className="elegant fade-up truncate text-[21px] leading-tight text-ink-2">
      {trimmed ? t("greet.named", { greeting, name: trimmed }) : greeting}
    </p>
  );
}
