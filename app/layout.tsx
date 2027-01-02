import "./layers.css";
import type { Metadata, Viewport } from "next";
import { NAME } from "@/lib/address";
import { inter, jetbrainsMono } from "@/lib/fonts";
import { AWAKE, REACT_STARTS, keepPress } from "@/lib/early-press";
import { heedLostFiles } from "@/lib/lost-files";
import { nightBlue, oneLine, siteUrl, siteUrlObject } from "@/lib/site";
import Awake from "@/components/layout/Awake";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Guide from "@/components/journey/Guide";
import Resume from "@/components/resume/Resume";
import Safe from "@/components/ui/Safe";
import { DevAnnotations } from "@/components/DevAnnotations";
import "./reset.css";
import "./names.css";
import "./globals.css";
import "./page.css";
import "./calm.css";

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
        {/* First in the page, so they hear of every lost file and of the first press. See lib/lost-files.ts and lib/early-press.ts */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(${String(heedLostFiles)})(document);(${String(keepPress)})(document,"${REACT_STARTS}","${AWAKE}")`,
          }}
        />
      </head>
      <body>
        {/* The sky */}
        <div className="ambient-glow" aria-hidden="true" />

        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <Navbar />
        <main id="main-content" className="whole">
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
        <Awake />
      </body>
    </html>
  );
}
