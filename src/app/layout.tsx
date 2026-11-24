import type { Metadata } from "next";
import { MantineProvider } from "@mantine/core";
import { mantineTheme } from "@/styles/theme";
import { SiteLayout } from "@/components/layout/site-layout";
import "@mantine/core/styles.css";
import "@/styles/variables.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crochet Shop",
  description: "Website bán len và hỗ trợ học móc len trực tuyến.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <MantineProvider theme={mantineTheme}>
          {/* Layout chung giúp mọi trang dùng cùng Header, điều hướng và Footer. */}
          <SiteLayout>{children}</SiteLayout>
        </MantineProvider>
      </body>
    </html>
  );
}
