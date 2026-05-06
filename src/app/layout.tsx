import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SharpScout | Birdeye New Token Radar",
  description: "A Birdeye-powered onchain radar for discovering fresh token launches with risk-aware scoring.",
  openGraph: {
    title: "SharpScout | Birdeye New Token Radar",
    description: "Fresh listings, trend rank, holder risk, and market quality in one fast Birdeye dashboard.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
