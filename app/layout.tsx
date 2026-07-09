import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小说结构工作台",
  description: "本地优先的小说灵感、大纲、角色和伏笔整理工具"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
