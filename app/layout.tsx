import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { catalogue } from "@/lib/catalogue";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const description =
  "Describe your LLM workload and see what it should cost, with cheaper models, caching and batch savings. Every price is sourced. Free, no login.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "CostScope: see what your LLM bill should be", template: "%s | CostScope" },
  description,
  openGraph: {
    title: "CostScope: see what your LLM bill should be",
    description,
    siteName: "CostScope",
    type: "website",
  },
  twitter: { card: "summary" },
};

export const viewport: Viewport = { themeColor: "#07231b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3">
          Skip to content
        </a>
        <header className="on-night">
          <div className="page flex min-h-20 items-center justify-between gap-4">
            <Link href="/" aria-label="CostScope home" className="flex">
              <Logo />
            </Link>
            <nav aria-label="Main" className="flex items-center gap-6">
              <Link href="/#method" className="py-2 hover:text-mint max-md:hidden">
                Method
              </Link>
              <Link href="/#sources" className="py-2 hover:text-mint max-md:hidden">
                Prices
              </Link>
              <Link href="/#questions" className="py-2 hover:text-mint max-md:hidden">
                Questions
              </Link>
              <Link href="/#start" className="btn-light">
                Scope my costs
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="on-night mt-24 overflow-hidden sm:mt-40">
          <div className="page flex flex-col gap-4 pt-16 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-md">A free tool from Meterline, a fictional company created for a hiring assignment.</p>
            <p>Prices checked {catalogue.version}</p>
          </div>
          <p
            aria-hidden="true"
            className="page -mb-[0.06em] pt-8 text-[19.5vw] leading-none font-semibold tracking-[-0.06em] text-accent min-[1200px]:text-[15rem]"
          >
            CostScope
          </p>
        </footer>
      </body>
    </html>
  );
}
