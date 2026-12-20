
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AppShell } from "@/components/layout/AppShell";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { PrototypeBootstrap } from "@/components/providers/PrototypeBootstrap";
import { ORGANIZATION_BRAND } from "@/lib/organization-brand";
import "./globals.css";

export const metadata: Metadata = {
  title: `${ORGANIZATION_BRAND.shortName} | Human Resource Management`,
  description:
    "A modern HRM SaaS platform for employee management, attendance, leave, payroll and workforce administration.",
  keywords: [
    ORGANIZATION_BRAND.shortName,
    "HRM",
    "HR software",
    "employee management",
    "attendance management",
    "HR SaaS",
  ],
  authors: [{ name: ORGANIZATION_BRAND.name }],
  creator: ORGANIZATION_BRAND.name,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: ORGANIZATION_BRAND.markPath, type: "image/svg+xml" }],
    apple: [{ url: ORGANIZATION_BRAND.markPath, type: "image/svg+xml" }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#061D3B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <LocaleProvider><ThemeProvider><CurrencyProvider><AppShell><PrototypeBootstrap />{children}</AppShell></CurrencyProvider></ThemeProvider></LocaleProvider>
      </body>
    </html>
  );
}


