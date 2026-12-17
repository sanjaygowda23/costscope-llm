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
  openGraph: { title: "CostScope: see what your LLM bill should be", description, siteName: "CostScope", type: "website" },
  twitter: { card: "summary" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3">
          Skip to content
        </a>
        <header className="border-b border-line">
          <div className="page flex min-h-16 items-center justify-between gap-4">
            <Link href="/" aria-label="CostScope home" className="flex">
              <Logo />
            </Link>
            <nav aria-label="Main" className="flex gap-5">
              <Link href="/#method" className="py-2 hover:text-accent">
                Method
              </Link>
              <Link href="/#questions" className="py-2 hover:text-accent">
                Questions
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="mt-24 border-t border-line bg-panel">
          <div className="page flex flex-col gap-4 py-12 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Logo />
              <p className="mt-3 max-w-md text-muted">
                A free tool from Meterline, a fictional company created for a hiring assignment.
              </p>
            </div>
            <p className="text-muted">Prices checked {catalogue.version}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
