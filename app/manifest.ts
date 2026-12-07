import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Escala de Porteiros",
    short_name: "Porteiros",
    description: "Escala mensal dos porteiros da igreja",
    start_url: "/escala",
    display: "standalone",
    background_color: "#f5f6f8",
    theme_color: "#1f5fbf",
    lang: "pt-BR",
    icons: [
      { src: "/icone/192", sizes: "192x192", type: "image/png" },
      { src: "/icone/512", sizes: "512x512", type: "image/png" },
      { src: "/icone/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
