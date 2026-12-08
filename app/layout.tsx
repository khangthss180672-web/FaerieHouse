import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://faeriehouse.onrender.com/";
const metadataBase = new URL(siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`);
const socialImage = new URL("og.png", metadataBase).toString();

export const dynamic = "force-static";

export const viewport: Viewport = { themeColor: "#070E0C", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase,
  title: "Faerie House - One House. Many Stories.",
  description: "Faerie - Một mảnh ghép của dự án Brothers & Sisters (Brosis) tại Đại học FPT TP.HCM, nơi những sinh viên đi trước đồng hành và kết nối cùng các tân sinh viên. Tại đây, bạn có thể gặp gỡ những thành viên của Nhà, khám phá các hoạt động và đọc những câu chuyện mới nhất của Faerie.",
  alternates: { canonical: "/" },
  icons: { icon: "/images/faerie-icon.png", apple: "/images/faerie-icon.png" },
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
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Cinzel: Latin-only display words. Chakra Petch + Be Vietnam Pro carry Vietnamese text. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- app-router root layout: this <head> is shared by every route */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Chakra+Petch:wght@500;600;700&family=Cinzel:wght@500;600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
