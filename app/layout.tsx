import type { Metadata, Viewport } from "next";
import { inter, jetbrainsMono } from "@/lib/fonts";
import { siteUrl, siteUrlObject } from "@/lib/site";
import { Navbar, Footer } from "@/components/layout";
import { JourneyRail } from "@/components/journey";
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
      <body className="min-h-screen max-w-full overflow-x-hidden bg-background font-sans text-foreground antialiased">
        {/* Ambient background glow */}
        <div className="ambient-glow" aria-hidden="true" />
        <div
          className="pointer-events-none fixed inset-0 -z-[15] overflow-x-hidden"
          aria-hidden="true"
        >
          <div className="gradient-blob gradient-blob--blue" />
          <div className="gradient-blob gradient-blob--purple" />
        </div>

        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <MotionProvider>
        <Navbar />
        <main id="main-content" className="min-w-0 max-w-full overflow-x-hidden pt-16">
          {children}
        </main>
        <JourneyRail />
        <Footer />
        </MotionProvider>
        <DevAnnotations />
      </body>
    </html>
  );
}
