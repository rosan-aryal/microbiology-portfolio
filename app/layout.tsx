import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { profile } from "@/content/profile";
import { isWebAddress } from "@/lib/profile";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/archivo.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
});
// Letters such as ś and ā live in a second file that loads only when a word needs it.
// The font loader reads these calls as text, so the range is written out twice.
const archivoExt = localFont({
  src: "./fonts/archivo-ext.woff2",
  weight: "100 900",
  declarations: [
    { prop: "font-stretch", value: "62% 125%" },
    { prop: "unicode-range", value: "U+0100-0130, U+0132-0151, U+0154-017F, U+018F, U+0192, U+01A0-01B0, U+01CD-01DC, U+01E6-01EB, U+0218-021B, U+1E24-1E25, U+1E62-1E63, U+1E6C-1E6D, U+1E80-1E85, U+1E9E, U+1EF2-1EF9, U+20A8-20BD" },
  ],
  variable: "--font-archivo-ext",
  preload: false,
  adjustFontFallback: false,
});
const literata = localFont({
  src: [
    { path: "./fonts/literata-normal.woff2", style: "normal", weight: "200 900" },
    { path: "./fonts/literata-italic.woff2", style: "italic", weight: "200 900" },
  ],
  variable: "--font-literata",
  adjustFontFallback: "Times New Roman",
});
const literataExt = localFont({
  src: "./fonts/literata-ext.woff2",
  weight: "200 900",
  declarations: [{ prop: "unicode-range", value: "U+0100-0130, U+0132-0151, U+0154-017F, U+018F, U+0192, U+01A0-01B0, U+01CD-01DC, U+01E6-01EB, U+0218-021B, U+1E24-1E25, U+1E62-1E63, U+1E6C-1E6D, U+1E80-1E85, U+1E9E, U+1EF2-1EF9, U+20A8-20BD" }],
  variable: "--font-literata-ext",
  preload: false,
  adjustFontFallback: false,
});

const title = `${profile.name}, microbiology`;
const picture = {
  url: "/share.png",
  width: 1200,
  height: 630,
  alt: `${profile.name}, microbiology. A streaked blood agar plate.`,
};

// Render tells the build which address it will be served from.
const address = isWebAddress(profile.siteUrl) ? profile.siteUrl : process.env.RENDER_EXTERNAL_URL;

export const metadata: Metadata = {
  metadataBase: address ? new URL(address) : undefined,
  title,
  description: profile.intro,
  openGraph: { title, description: profile.intro, type: "profile", locale: "en", images: picture },
  twitter: { card: "summary_large_image", title, description: profile.intro, images: picture },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#e4ebec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${archivoExt.variable} ${literata.variable} ${literataExt.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
