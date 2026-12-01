import { createContext, useContext } from "react";

/**
 * Fica true quando o ecrã de abertura sai. Até lá o Início já está montado por baixo, mas os
 * números e os gráficos esperam, para se verem a crescer e a desenhar.
 */
export const IntroContext = createContext(true);

export const useIntroDone = () => useContext(IntroContext);
