import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

type Props = {
  icon: Icon;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
};

/** Cartão dos gráficos, ao estilo dos widgets do iOS */
export default function ChartCard({ icon: Glyph, title, meta, children }: Props) {
  return (
    <div className="flex h-full flex-col rounded-[20px] bg-s1 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-3">
          <Glyph size={15} weight="bold" />
          {title}
        </h3>
        {meta && <div className="text-[12px] text-ink-3">{meta}</div>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

export function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="grid h-full place-items-center text-center text-[14px] text-ink-3">
      {text}
    </div>
  );
}
