import { useEffect, useState } from "react";

/**
 * Fica true dois frames depois de `active` (e não volta atrás), para as transições
 * CSS dos gráficos arrancarem do zero na primeira vez que aparecem.
 */
export function useReady(active: boolean): boolean {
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
