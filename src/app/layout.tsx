import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "adgLead — Prospection B2B intelligente pour l'Afrique",
  description:
    "Trouvez des prospects B2B qualifiés sur Google Maps en Afrique, générez des messages WhatsApp, SMS et Facebook sur mesure par IA et exportez en CSV.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
