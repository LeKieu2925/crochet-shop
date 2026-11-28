import type { Metadata } from "next";
import localFont from "next/font/local";
import { MantineProvider } from "@mantine/core";
import { mantineTheme } from "@/styles/theme";
import { SiteLayout } from "@/components/layout/site-layout";
import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "@/styles/variables.css";
import "./globals.css";

const beVietnamPro = localFont({
  src: [
    { path: "../styles/fonts/BeVietnamPro-Regular.ttf", weight: "400" },
    { path: "../styles/fonts/BeVietnamPro-SemiBold.ttf", weight: "600" },
  ],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Crochet Shop",
  description: "Website bán len và hỗ trợ học móc len trực tuyến.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body>
        <MantineProvider theme={mantineTheme}>
          {/* Layout chung giúp mọi trang dùng cùng Header, điều hướng và Footer. */}
          <SiteLayout>{children}</SiteLayout>
        </MantineProvider>
      </body>
    </html>
  );
}
