import { createElement } from "react";
import { iconFor } from "@/components/icons";
import { colorOf } from "@/lib/palette";
import type { Category } from "@/lib/types";

type Props = {
  category?: Pick<Category, "icon" | "color">;
  size?: number;
  /** Cor que está por trás: o fundo fica opaco com o mesmo tom (para ícones sobrepostos) */
  surface?: string;
};

/** Ícone da categoria em estilo "tinted" do iOS: fundo suave e símbolo na cor */
export default function CategoryGlyph({ category, size = 28, surface = "transparent" }: Props) {
  const hex = colorOf(category);
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        // escuro: fundo suave e símbolo na cor; claro: fundo na cor e símbolo branco (--icon-*)
        background: `color-mix(in srgb, ${hex} var(--icon-fill, 20%), ${surface})`,
        color: `color-mix(in oklab, ${hex}, white var(--icon-glyph, 0%))`,
      }}
    >
      {createElement(iconFor(category?.icon), {
        size: Math.round(size * 0.56),
        weight: "fill",
      })}
    </span>
  );
}
