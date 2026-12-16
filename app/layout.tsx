import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./fonts.css";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://faeriehouse.onrender.com/";
const metadataBase = new URL(siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`);
const socialImage = new URL("og.png", metadataBase).toString();
// Self-hosted fonts (app/fonts.css). Preload only the two faces the first screen paints with:
// the display face of the hero wordmark and the body face. Paths follow the deploy base.
const preloadFonts = ["chakra-petch-700-latin.woff2", "be-vietnam-pro-400-latin.woff2"].map((file) => new URL(`fonts/${file}`, metadataBase).pathname);

export const dynamic = "force-static";

export const viewport: Viewport = { themeColor: "#070E0C", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase,
  title: "Faerie House - One House. Many Stories.",
  description: "Faerie - Một mảnh ghép của dự án Brothers & Sisters (Brosis) tại Đại học FPT TP.HCM, nơi những sinh viên đi trước đồng hành và kết nối cùng các tân sinh viên. Tại đây, bạn có thể gặp gỡ những thành viên của Nhà, khám phá các hoạt động và đọc những câu chuyện mới nhất của Faerie.",
  alternates: { canonical: "/" },
  // Browsers fetch the icon on every first visit: 48 px (3 kB), not the 256 px original (67 kB).
  icons: {
    icon: { url: "/images/faerie-icon-48.png", sizes: "48x48", type: "image/png" },
    apple: { url: "/images/faerie-icon-180.png", sizes: "180x180" },
  },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Faerie House - One House. Many Stories.",
    description: "Gặp những người đồng hành, khám phá hoạt động và câu chuyện của Faerie tại Đại học FPT TP.HCM.",
    url: metadataBase.toString(),
    siteName: "Faerie House",
    type: "website",
    locale: "vi_VN",
    images: [{ url: socialImage, width: 1734, height: 907, alt: "Faerie Brothers & Sisters FPTU" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Faerie House - One House. Many Stories.",
    description: "Nhà Brothers & Sisters tại Đại học FPT TP.HCM.",
    images: [socialImage],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // React hoists these into <head> once (rendering <link rel="preload"> elements would emit them twice).
  preloadFonts.forEach((href) => preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" }));
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
