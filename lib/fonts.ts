import localFont from "next/font/local";

/** Fonts live in the project, so a build never has to download them. */
export const inter = localFont({
  src: "./font-files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  adjustFontFallback: "Arial",
});

export const jetbrainsMono = localFont({
  // Only used inside demos and code, so it can wait
  preload: false,
  src: "./font-files/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-mono",
  adjustFontFallback: false,
});
