import type { Metadata } from "next";
import { Be_Vietnam_Pro, Geist_Mono } from "next/font/google";
import { SITE_URL } from "@dxmd/shared/utils";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-geist-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Bản Đồ Bất Động Sản 3D | DXMD Vietnam",
    template: "%s | DXMD Vietnam",
  },
  icons: {
    icon: "/dxmd-mark.png",
    shortcut: "/dxmd-mark.png",
    apple: "/apple-touch-icon.png",
  },
  description: "Trải nghiệm bản đồ dự án bất động sản tương tác 3D. Khám phá các dự án tiềm năng, xem thông tin nhà mẫu, video review và nhận chỉ đường chính xác.",
  keywords: ["bản đồ bất động sản", "DXMD Vietnam", "bản đồ dự án", "bất động sản 3D", "real estate map", "nhà mẫu"],
  authors: [{ name: "DXMD Vietnam" }],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "/",
    title: "Bản Đồ Bất Động Sản Tương Tác | DXMD Vietnam",
    description: "Khám phá các dự án bất động sản qua không gian bản đồ mở. Xem chi tiết vị trí, nhà mẫu và tìm lộ trình di chuyển nhanh chóng.",
    siteName: "DXMD RealMap",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "DXMD Vietnam Real Estate Map",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bản Đồ Bất Động Sản Tương Tác | DXMD Vietnam",
    description:
      "Khám phá các dự án bất động sản qua không gian bản đồ mở. Xem chi tiết vị trí, nhà mẫu và tìm lộ trình di chuyển nhanh chóng.",
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://api.mapbox.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://events.mapbox.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://dxmdvietnam.vn" />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="DXMD RealMap AI Knowledge Index" />
      </head>
      <body
        className={`${beVietnamPro.variable} ${geistMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
