import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import "./globals.css";

// No iPhone usa-se a letra do sistema (SF Pro); a Inter é só a alternativa noutros sistemas
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Centflow",
  description: "know where every cent goes",
  applicationName: "Centflow",
  appleWebApp: {
    capable: true,
    title: "Centflow",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${inter.variable} h-full`}>
      <body className="min-h-full font-sans">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
