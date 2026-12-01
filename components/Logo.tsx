/**
 * O logo: o ¢ dentro de um círculo, com o mesmo traço de pontas redondas. Desenho numa
 * caixa de 100 × 100. O ¢ (o "C" aberto a ±42° e os dois traços) fica a 62% dentro do círculo.
 */
export const CENT_ARC = "M 67.43 36.62 A 20 20 0 1 0 67.43 63.38";
/** Traços desenhados a partir do arco para fora (para a animação de desenho) */
export const CENT_TICK_TOP = "M 54.11 25 L 54.11 12.69";
export const CENT_TICK_BOTTOM = "M 54.11 75 L 54.11 87.31";
export const CENT_STROKE = 12.69;
/** Círculo a começar em cima, no sentido dos ponteiros do relógio */
export const RING = "M 50 5 A 45 45 0 1 1 50 95 A 45 45 0 1 1 50 5";
const SCALE = 0.62;
export const LOGO_COLOR = "#5eead4";

/** Traços do logo; com `draw`, desenham-se como no ecrã de abertura */
export function LogoMark({ draw = false, delay = 0 }: { draw?: boolean; delay?: number }) {
  const anim = (start: number, duration?: number) =>
    draw
      ? {
          pathLength: 1,
          className: "splash-draw",
          style: { animationDelay: `${delay + start}s`, ...(duration ? { animationDuration: `${duration}s` } : {}) },
        }
      : {};
  return (
    <g fill="none" stroke={LOGO_COLOR} strokeLinecap="round" strokeLinejoin="round">
      <path d={RING} strokeWidth={CENT_STROKE * SCALE} {...anim(0.05, 0.7)} />
      <g transform={`translate(50 50) scale(${SCALE}) translate(-50 -50)`} strokeWidth={CENT_STROKE}>
        <path d={CENT_ARC} {...anim(0.25, 0.5)} />
        <path d={CENT_TICK_TOP} {...anim(0.55, 0.3)} />
        <path d={CENT_TICK_BOTTOM} {...anim(0.55, 0.3)} />
      </g>
    </g>
  );
}
