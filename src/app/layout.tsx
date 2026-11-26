import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jenaka Coffee POS & KDS",
  description: "Point of Sale & Kitchen Display System for Jenaka Coffee House of Taste",
  icons: {
    icon: "/images/brand/favicon.png",
    shortcut: "/images/brand/favicon.png",
    apple: "/images/brand/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-jenaka-bg text-jenaka-charcoal antialiased">
        {children}
      </body>
    </html>
  );
}
