/**
 * Som e vibração dos botões principais.
 *
 * Som (como recomenda o Material Design): um som de destaque só no momento importante (guardar
 * uma despesa) e toques discretos nas ações diretas (separadores, +, teclado); o resto em
 * silêncio. Sintetizado com Web Audio, curto e baixinho. A sessão de áudio fica em "ambient"
 * (Safari 16.4+) para misturar com a música em vez de a parar. O Safari só deixa tocar depois
 * do primeiro toque no ecrã, por isso a abertura da app não pode ter som.
 *
 * Vibração: o Safari do iPhone não tem a API de vibração; só o interruptor nativo
 * (<input type=checkbox switch>, Safari 17.4+) vibra quando é tocado, por isso os botões
 * principais têm um por cima, invisível (ver HapticTap). A Apple tirou isto no iOS 26.5.
 * No Android usa-se navigator.vibrate.
 */

let soundsOn = true;

/** Chamado pelo store quando as definições mudam */
export function setSounds(on: boolean) {
  soundsOn = on;
}

export function vibrate() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
}

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    const Ctx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    context = new Ctx();
  }
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

/** Uma nota de "vidro": seno com um harmónico suave, a deslizar de `from` para `to` Hz */
function note(ctx: AudioContext, at: number, from: number, to: number, duration: number, volume: number) {
  const out = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 4200;
  out.gain.setValueAtTime(0.0001, at);
  out.gain.exponentialRampToValueAtTime(volume, at + 0.006);
  out.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  filter.connect(out).connect(ctx.destination);
  for (const [type, ratio, level] of [
    ["sine", 1, 1],
    ["triangle", 2, 0.12],
  ] as const) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from * ratio, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to * ratio, at + duration * 0.7);
    gain.gain.value = level;
    osc.connect(gain).connect(filter);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }
}

export type Sound = "tap" | "key" | "save" | "delete";

/**
 * tap: separadores e + · key: teclas do valor (como o clique do teclado do iPhone)
 * save: despesa guardada (duas notas a subir) · delete: apagar (a descer)
 */
export function playSound(kind: Sound) {
  if (!soundsOn) return;
  try {
    const ctx = audio();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === "tap") note(ctx, now, 1320, 1180, 0.05, 0.03);
    else if (kind === "key") note(ctx, now, 1040, 1000, 0.035, 0.022);
    else if (kind === "save") {
      note(ctx, now, 1318.5, 1318.5, 0.2, 0.045); // mi
      note(ctx, now + 0.075, 1975.5, 1975.5, 0.28, 0.04); // si
    } else note(ctx, now, 880, 587, 0.16, 0.035);
  } catch {
    // sem áudio: a app segue sem som
  }
}
