import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arca Gestão — gestão de atendimentos, documentos e estoque",
  description:
    "Sistema multi-unidade para funerárias: documentos A4 em cascata, controle de estoque de urnas e coroas, página pública para WhatsApp. Teste grátis por 30 dias.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Aplica o tema salvo antes da hidratação para evitar "flash" de cor. */
const themeScript = `try{var t=localStorage.getItem('vg_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
