import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "منصة الصوت الذكي | الذكاء الاصطناعي للصوتيات",
  description: "المنصة الاحترافية الأحدث لتحويل النصوص إلى كلام منطوق بأصوات طبيعية عالية الجودة وتحويل التسجيلات والملفات الصوتية إلى نصوص مكتوبة بدقة فائقة باستخدام تقنيات الذكاء الاصطناعي من جوجل.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
  maximumScale: 1.0,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} h-full antialiased`}
    >
      <body className="font-sans min-h-full bg-slate-950 text-slate-100 selection:bg-teal-500/30 selection:text-teal-200">
        {children}
      </body>
    </html>
  );
}
