/**
 * Vibração nos toques principais.
 *
 * O Safari do iPhone não tem a API de vibração: só o interruptor nativo
 * (<input type=checkbox switch>, Safari 17.4+) vibra quando é tocado, por isso os botões
 * principais têm um por cima, invisível (ver HapticTap). A Apple tirou isto no iOS 26.5;
 * aí os botões funcionam na mesma, só não vibram. No Android usa-se navigator.vibrate.
 */
export function vibrate() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
}
