import localFont from "next/font/local";

/**
 * Fonts live in the project, so a build never has to download them. The site uses weights 400 to 700,
 * so these files hold only those; the full ones are beside them. To make them again:
 * `uvx --from 'fonttools[woff]' fonttools varLib.instancer <full file> wght=400:700 -o <new file>`
 */
export const inter = localFont({
  src: "./font-files/inter-latin-wght-400-700.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--font-inter",
  adjustFontFallback: "Arial",
});

export const jetbrainsMono = localFont({
  // Only used inside demos and code, so it can wait
  preload: false,
  src: "./font-files/jetbrains-mono-latin-wght-400-700.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--font-mono",
  adjustFontFallback: false,
});
