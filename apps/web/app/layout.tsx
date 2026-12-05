import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth-controls.css";

export const metadata: Metadata = {
  title: "منصة الزواج الجاد",
  description:
    "منصة عربية للزواج الجاد، تضع الصدق والخصوصية والموافقة المتبادلة في أساس التجربة."
};

export const viewport: Viewport = {
  themeColor: "#102F2B",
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
