/**
 * No iPhone, as animações que o motion passa para a GPU (Web Animations: opacidade, filtros)
 * mostram durante um frame o valor antigo quando acabam — vê-se a página a piscar.
 * Com `onUpdate` o motion corre-as em JS, frame a frame, e esse salto desaparece.
 * Usar em todos os componentes do motion que animam opacidade ou filtros.
 */
export const noFlash = { onUpdate: () => {} };

/** Linha que entra a crescer e sai a encolher (listas onde se apaga e acrescenta) */
export const collapse = {
  ...noFlash,
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { type: "spring", stiffness: 420, damping: 40, opacity: { duration: 0.2 } },
} as const;

/** Mosaico que aparece/desaparece com escala (grelhas) */
export const pop = {
  ...noFlash,
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { type: "spring", stiffness: 420, damping: 32 },
} as const;

/** Troca rápida entre dois estados no mesmo sítio (botão ↔ campo, linha ↔ confirmação) */
export const swap = {
  ...noFlash,
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { type: "spring", stiffness: 500, damping: 42, opacity: { duration: 0.15 } },
} as const;

/** Aparecer/desaparecer só com opacidade (e um pequeno deslize opcional) */
export const fade = (y = 0, duration = 0.18) =>
  ({
    ...noFlash,
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -y },
    transition: { duration },
  }) as const;
