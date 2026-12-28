import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteConfig } from "@/config/site";
import { CustomCursor } from "@/components/ui/CustomCursor";
import "./globals.css";

const display = localFont({
  src: "../fonts/Newsreader-Variable.woff2",
  variable: "--font-newsreader",
  weight: "200 800",
  display: "swap",
});

const sans = localFont({
  src: "../fonts/SchibstedGrotesk-Variable.woff2",
  variable: "--font-schibsted",
  weight: "400 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050505",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <head>
        {/* Without JS the intro never runs, so show everything. */}
        <noscript>
          <style>{`[data-intro]{opacity:1!important}.ring-path{stroke-dashoffset:0!important}`}</style>
        </noscript>
      </head>
      <body>
        {children}
        <CustomCursor />
      </body>
    </html>
  );
}
