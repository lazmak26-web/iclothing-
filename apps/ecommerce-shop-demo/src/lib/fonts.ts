import localFont from "next/font/local";

// Served from the package, so a build never has to reach Google Fonts.
export const sans = localFont({
  src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--app-font-sans",
});

export const serif = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2",
      weight: "300 700",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  display: "swap",
  variable: "--app-font-serif",
});

// The brush script of the store's name, and nothing else.
export const script = localFont({
  src: "../../node_modules/@fontsource/mr-dafoe/files/mr-dafoe-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  variable: "--app-font-script",
});
