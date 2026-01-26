import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "깔끔한 이별을 위한 메시지 만들기 | Say_goodbye",
  description: "당신의 상황에 꼭 맞는 마지막 인사를 대신 써 드립니다.",
  manifest: "/manifest.json",
  openGraph: {
    title: "깔끔한 이별을 위한 메시지 만들기 | Say_goodbye",
    description: "당신의 상황에 꼭 맞는 마지막 인사를 대신 써 드립니다.",
    siteName: "Say_goodbye",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${inter.className} antialiased bg-slate-50 dark:bg-slate-950`}>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
