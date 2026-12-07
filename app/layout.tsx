import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Escala de Porteiros",
  description: "Escala mensal dos porteiros da igreja",
  appleWebApp: { capable: true, title: "Porteiros", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#1f5fbf",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
