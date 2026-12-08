import { Geist, Geist_Mono } from "next/font/google";
import placeholders from "@/configs/placeholders";
import "./globals.css";
import ConfigProvider from "@/components/ConfigProvider/ConfigProvider";
import AppShell from "@/components/AppShell/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: placeholders.app.title,
  description: placeholders.metadata.description,
};

// Keep the app shell and session configuration shared across route changes.
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <ConfigProvider>
          <AppShell>{children}</AppShell>
        </ConfigProvider>
      </body>
    </html>
  );
}
