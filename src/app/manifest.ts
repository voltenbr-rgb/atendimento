import type { MetadataRoute } from "next";

/** Manifesto do aplicativo (PWA): permite instalar o Arca Gestão no celular e no computador. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Arca Gestão",
    short_name: "Arca Gestão",
    description: "Gestão de atendimentos, documentos e estoque para funerárias.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#eef5fc",
    theme_color: "#17283d",
    lang: "pt-BR",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
