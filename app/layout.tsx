import type { Metadata, Viewport } from "next";
import { inter, jetbrainsMono } from "@/lib/fonts";
import { heedLostFiles } from "@/lib/lost-files";
import { nightBlue, siteUrl, siteUrlObject } from "@/lib/site";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Guide from "@/components/journey/Guide";
import Resume from "@/components/resume/Resume";
import Safe from "@/components/ui/Safe";
import { DevAnnotations } from "@/components/DevAnnotations";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Debayan Biswas, Software Engineer",
    template: "%s | Debayan Biswas",
  },
  description: "Backend engineer specialized in AI systems and integrations.",
  metadataBase: siteUrlObject,
  openGraph: {
    title: "Debayan Biswas, Software Engineer",
    description: "Backend engineer specialized in AI systems and integrations.",
    url: siteUrl,
    siteName: "Debayan Biswas",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Debayan Biswas, Software Engineer",
    description: "Backend engineer specialized in AI systems and integrations.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: nightBlue,
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        {/* First in the page, so it hears of every file that gets lost. See lib/lost-files.ts */}
        <script dangerouslySetInnerHTML={{ __html: `(${String(heedLostFiles)})(document)` }} />
      </head>
      <body className="min-h-screen max-w-full overflow-x-clip bg-bg font-sans text-primary antialiased">
        {/* The sky */}
        <div className="ambient-glow" aria-hidden="true" />

        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <Navbar />
        <main id="main-content" className="min-w-0 max-w-full overflow-x-clip pt-16">
          {children}
        </main>
        <Safe>
          <Guide />
        </Safe>
        <Footer />
        <Safe>
          <Resume />
        </Safe>
        <DevAnnotations />
      </body>
    </html>
  );
}
