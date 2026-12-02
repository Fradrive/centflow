import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import "./globals.css";

// No iPhone usa-se a letra do sistema (SF Pro); a Inter é só a alternativa noutros sistemas
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Letra elegante da frase da marca e da saudação
const elegant = Instrument_Serif({
  variable: "--font-elegant",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Centflow",
  description: "know where every cent goes",
  applicationName: "Centflow",
  appleWebApp: {
    capable: true,
    title: "Centflow",
    // "default" e não "black-translucent": com esse, o iOS não deixa a app chegar ao fundo do ecrã
    // (fica uma faixa por baixo da barra de baixo, do tamanho da barra de estado)
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// A língua por omissão é o inglês; a app troca lang/dir quando o idioma escolhido é outro
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" dir="ltr" className={`${inter.variable} ${elegant.variable} h-full`}>
      <body className="min-h-full font-sans">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
