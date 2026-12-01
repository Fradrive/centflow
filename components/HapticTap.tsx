"use client";

/**
 * Interruptor nativo invisível dentro de um botão: no iPhone (iOS 17.4 a 26.4) o toque nele
 * dá a vibração do sistema. O clique sobe para o botão, que trata dele como sempre.
 * (A mesma técnica da biblioteca ios-haptics.)
 */
export default function HapticTap() {
  return (
    <input
      ref={(el) => el?.setAttribute("switch", "")}
      type="checkbox"
      aria-hidden
      tabIndex={-1}
      className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
      style={{ clipPath: "inset(0 round 999px)", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
    />
  );
}
