import { Geist, Geist_Mono } from "next/font/google";
import placeholders from "@/config/placeholders";
import "./globals.css";
import ConfigProvider from "@/components/ConfigProvider/ConfigProvider";
import TemplateWorkspace from "@/components/TemplateWorkspace/TemplateWorkspace";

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

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <ConfigProvider>
          <TemplateWorkspace>{children}</TemplateWorkspace>
        </ConfigProvider>
      </body>
    </html>
  );
}
