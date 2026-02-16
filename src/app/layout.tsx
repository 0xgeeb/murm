import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Murmuration",
  description: "A real-time starling murmuration simulation",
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
