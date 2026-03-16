import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediXpert",
  description: "AI-Powered Healthcare Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "'Space Grotesk', 'Inter', system-ui, sans-serif" }}>{children}</body>
    </html>
  );
}
