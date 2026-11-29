/** Linha que entra a crescer e sai a encolher (listas onde se apaga e acrescenta) */
export const collapse = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { type: "spring", stiffness: 420, damping: 40, opacity: { duration: 0.2 } },
} as const;

/** Mosaico que aparece/desaparece com escala (grelhas) */
export const pop = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { type: "spring", stiffness: 420, damping: 32 },
} as const;

/** Troca rápida entre dois estados no mesmo sítio (botão ↔ campo, linha ↔ confirmação) */
export const swap = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { type: "spring", stiffness: 500, damping: 42, opacity: { duration: 0.15 } },
} as const;
