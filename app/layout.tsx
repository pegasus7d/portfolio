import type { Metadata, Viewport } from "next";
import { NAME } from "@/lib/address";
import { inter, jetbrainsMono } from "@/lib/fonts";
import { heedLostFiles } from "@/lib/lost-files";
import { nightBlue, oneLine, siteUrl, siteUrlObject } from "@/lib/site";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Guide from "@/components/journey/Guide";
import Resume from "@/components/resume/Resume";
import Safe from "@/components/ui/Safe";
import { DevAnnotations } from "@/components/DevAnnotations";
import "./globals.css";
import "./page.css";

const TITLE = `${NAME}, Software Engineer`;

export const metadata: Metadata = {
  title: {
    default: TITLE,
    template: `%s | ${NAME}`,
  },
  description: oneLine,
  metadataBase: siteUrlObject,
  openGraph: {
    title: TITLE,
    description: oneLine,
    url: siteUrl,
    siteName: NAME,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: oneLine,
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
