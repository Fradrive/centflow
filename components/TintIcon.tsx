import type { Icon } from "@phosphor-icons/react";

/** Ícone "tinted" do iOS: símbolo na sua cor, fundo suave da mesma cor */
export default function TintIcon({ icon: Glyph, color }: { icon: Icon; color: string }) {
  return (
    <span
      className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px]"
      style={{
        background: `color-mix(in srgb, ${color} var(--icon-fill, 18%), transparent)`,
        color: `color-mix(in oklab, ${color}, white var(--icon-glyph, 0%))`,
      }}
    >
      <Glyph size={18} weight="fill" />
    </span>
  );
}
