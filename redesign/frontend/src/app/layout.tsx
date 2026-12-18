import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";

const bangla = Noto_Sans_Bengali({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
});

export const metadata: Metadata = {
  title: "মাতৃকণ্ঠ | Matrikontho",
  description: "বাংলা ভয়েসে মাতৃস্বাস্থ্য ঝুঁকি স্ক্রিনিং ও রেফারেল সহায়ক",
  appleWebApp: { title: "মাতৃকণ্ঠ", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#9b3a6b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${bangla.variable} h-full antialiased`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before React loads. */}
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
