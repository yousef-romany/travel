import "../app/globals.css"
import "@/components/seasonal/seasonal.css"
import type { Metadata, Viewport } from "next";
import { Playfair_Display, Work_Sans } from "next/font/google";
import { Suspense } from "react";
import { ThemeProvider } from "@/components/Providers";
import { Toaster } from "@/components/ui/sonner";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import ScrollToTop from "@/components/ScrollToTop";
import ErrorBoundary from "@/components/ErrorBoundary";
import { PerformanceMonitor } from "@/components/performance/PerformanceMonitor";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo-config";
import { getClusters } from "@/lib/i18n/clusters";

// Brand fonts (self-hosted by next/font at build time, no runtime Google request):
// Playfair Display for headings, Work Sans for text (shared with the Youth site).
const displayFont = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});
const bodyFont = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});
const fontVariables = {
  sans: displayFont.variable,
  mono: bodyFont.variable,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Egypt Tours & Travel Packages | ZoeHoliday",
    template: "%s | ZoeHoliday"
  },
  description: "Plan Egypt tours with local experts: private Pyramids visits, Nile cruises, Luxor temples and custom travel packages from ZoeHoliday.",
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "Travel & Tourism",
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ZoeHoliday',
    startupImage: [
      {
        url: '/icons/icon-512x512.png',
        media: '(device-width: 768px) and (device-height: 1024px)',
      },
    ],
  },
  applicationName: 'ZoeHoliday',
  // No site-wide canonical / og:url here: every page sets its own, and a
  // default of "/" would make any page that forgets it canonicalise to home.
  formatDetection: {
    email: true,
    address: true,
    telephone: true,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "ZoeHoliday - Egypt Travel & Tours",
    title: "Egypt Travel & Tour Packages | ZoeHoliday - Pyramids, Nile & Ancient Temples",
    description: "Premium travel experiences in Egypt. Discover premium private tours of the Pyramids of Giza and luxury Nile cruises with our family-run business and expert local guides.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "ZoeHoliday - Egypt Tours: Pyramids of Giza, Nile Cruises, Luxor Temples & Red Sea Adventures",
        type: "image/jpeg",
      },
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "ZoeHoliday Logo",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@zoeholiday",
    creator: "@zoeholiday",
    title: "Egypt Travel & Tours | Pyramids, Nile Cruises & Ancient Wonders | ZoeHoliday",
    description: "Premium travel experiences in Egypt. Discover premium private tours of the Pyramids of Giza and luxury Nile cruises with our family-run business and expert local guides.",
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION || "lPn8MP-8chhi7XKEZeAbSyMqBcRpx4khZK6aKDqS4vs",
  },
  other: {
    'geo.region': 'EG',
    // The office is in Luxor.
    'geo.placename': 'Luxor',
    'geo.position': '25.6872;32.6396',
    'ICBM': '25.6872, 32.6396',
  },
};

export const viewport: Viewport = {
  themeColor: "#d4af37",
  colorScheme: "dark", // the site is dark mode only
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // <html> is rendered once for every cluster, so its lang is set from the URL
  // prefix (/de -> de-DE) before first paint instead of being "en" everywhere.
  // Reading the request (headers()) here would make every page dynamic.
  const clusterLangs = Object.fromEntries((await getClusters()).map((c) => [c.slug, c.hreflang]));
  const langScript = `(function(){var m=${JSON.stringify(clusterLangs).replace(/</g, "\\u003c")};var s=location.pathname.split("/")[1];if(m[s])document.documentElement.lang=m[s];})();`;

  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }} suppressHydrationWarning={true}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
        {/* DNS Prefetch & Preconnect for Performance */}
        <link rel="preconnect" href="https://dashboard.zoeholidays.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://dashboard.zoeholidays.com" />
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
        {/* PWA Meta Tags */}
        <meta name="application-name" content="ZoeHoliday" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="ZoeHoliday" />
        <meta name="msapplication-TileColor" content="#d4af37" />
        <meta name="msapplication-tap-highlight" content="no" />

        {/* Optimized: Only include most common iPhone/iPad splash screens */}
        {/* iPhone 14 Pro Max / 15 Pro Max */}
        <link rel="apple-touch-startup-image" href="/icons/apple-splash-1290-2796.jpg" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" />
        {/* iPhone 14/15 Pro */}
        <link rel="apple-touch-startup-image" href="/icons/apple-splash-1179-2556.jpg" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" />
        {/* iPhone 11 Pro / X / XS */}
        <link rel="apple-touch-startup-image" href="/icons/apple-splash-1125-2436.jpg" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" />
        {/* iPad Pro 12.9" */}
        <link rel="apple-touch-startup-image" href="/icons/apple-splash-2048-2732.jpg" media="(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" />

        {/* Apple Touch Icons */}
        <link rel="apple-touch-icon" sizes="152x152" href="/icons/icon-152x152.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" sizes="167x167" href="/icons/icon-192x192.png" />

        {/* Favicons */}
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-72x72.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-72x72.png" />
        <link rel="shortcut icon" href="/favicon.ico" />

        {/* Apple Splash Screens */}
        <link rel="apple-touch-startup-image" href="/icons/icon-512x512.png" />
      </head>
      <body
        className={`antialiased relative ${fontVariables.sans} ${fontVariables.mono}`}
      >
        <ErrorBoundary>
          {/* Dark mode only: forced, so a saved "light" choice or the OS setting cannot switch it */}
          <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false}>
            <PerformanceMonitor />
            <div className="pt-[70px]">{children}</div>
            <ScrollToTop />
            <Toaster />
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
