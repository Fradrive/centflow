import { useEffect, useState } from "react";
import { useIntroDone } from "@/components/intro";

/**
 * Fica true dois frames depois de `active` (e não volta atrás), para as transições
 * CSS dos gráficos arrancarem do zero na primeira vez que aparecem.
 */
export function useReady(visible: boolean): boolean {
  // também espera que o ecrã de abertura saia
  const intro = useIntroDone();
  const active = visible && intro;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active || ready) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [active, ready]);

  return ready;
}
