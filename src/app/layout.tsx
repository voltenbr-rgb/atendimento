import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { PwaRegistrar } from "@/components/pwa";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arca Gestão — gestão de atendimentos, documentos e estoque",
  description:
    "Sistema multi-unidade para funerárias: documentos A4, controle de estoque de urnas e coroas, página pública para WhatsApp. Teste grátis por 30 dias.",
  applicationName: "Arca Gestão",
  appleWebApp: { capable: true, title: "Arca Gestão", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#17283d" },
    { media: "(prefers-color-scheme: dark)", color: "#0a121e" },
  ],
};

/** Aplica o tema salvo antes da hidratação para evitar "flash" de cor. */
const themeScript = `try{var t=localStorage.getItem('vg_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <PwaRegistrar />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
