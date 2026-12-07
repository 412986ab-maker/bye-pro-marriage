import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth-controls.css";

export const metadata: Metadata = {
  title: "ميثاق للزواج",
  description:
    "ميثاق للزواج: مساحة عربية جادة تقوم على المودة والرحمة والخصوصية والثقة."
};

export const viewport: Viewport = {
  themeColor: "#481078",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
