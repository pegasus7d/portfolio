import type { Metadata, Viewport } from "next";
import { inter, jetbrainsMono } from "@/lib/fonts";
import { siteUrl, siteUrlObject } from "@/lib/site";
// Straight from their own files: the index files also bring in GSAP, which most pages never use
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Guide from "@/components/journey/Guide";
import MotionProvider from "@/components/ui/MotionProvider";
import { DevAnnotations } from "@/components/DevAnnotations";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Debayan Biswas — Software Engineer",
    template: "%s | Debayan Biswas",
  },
  description:
    "Backend engineer specialized in AI systems and integrations.",
  metadataBase: siteUrlObject,
  openGraph: {
    title: "Debayan Biswas — Software Engineer",
    description:
      "Backend engineer specialized in AI systems and integrations.",
    url: siteUrl,
    siteName: "Debayan Biswas",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Debayan Biswas — Software Engineer",
    description:
      "Backend engineer specialized in AI systems and integrations.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#000000" },
  ],
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen max-w-full overflow-x-clip bg-background font-sans text-foreground antialiased">
        {/* The sky */}
        <div className="ambient-glow" aria-hidden="true" />

        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <MotionProvider>
        <Navbar />
        <main id="main-content" className="min-w-0 max-w-full overflow-x-clip pt-16">
          {children}
        </main>
        <Guide />
        <Footer />
        </MotionProvider>
        <DevAnnotations />
      </body>
    </html>
  );
}
