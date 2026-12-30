import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Martian_Mono } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Served from our own domain, so text doesn't wait on a third-party stylesheet.
const mono = Martian_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-martian" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description:
    "An agent that triages Claude API support tickets against Anthropic's public docs, and a rules engine that decides when a human takes over.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${mono.variable} ${serif.variable}`}>
      <head>
        {/* General Sans is only on Fontshare. Google fonts are self-hosted above. */}
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f%5B%5D=general-sans@400,500,600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
