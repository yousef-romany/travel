import type { NextConfig } from "next";
import withPWA from "next-pwa";

const noindexRoutes = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/email-confirmation",
  "/complete-profile",
  "/edit-profile",
  "/me",
  "/dashboard/:path*",
  "/wishlist",
  "/compare",
  "/booking/:path*",
  "/invoices/:path*",
  "/invoice-demo",
  "/book-custom-trip/:path*",
  "/plan-your-trip/:tripId",
  "/programs/:slug/book",
  "/seo-dashboard",
  "/placesTogo/services-demo",
];

// Country sites (clusters) prefix every page: /de/compare, /us/login...
const CLUSTER_PREFIX = "/:cluster([a-z]{2,8}(?:-[a-z]{2,8})?)";
const withClusterVariants = <T extends { source: string; destination?: string }>(rules: T[]): T[] => [
  ...rules,
  ...rules.map((rule) => ({
    ...rule,
    source: `${CLUSTER_PREFIX}${rule.source}`,
    ...(rule.destination !== undefined && {
      destination: rule.destination === "/" ? "/:cluster" : `/:cluster${rule.destination}`,
    }),
  })),
];

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://www.instagram.com https://www.paypal.com https://www.sandbox.paypal.com https://www.paypalobjects.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://dashboard.zoeholidays.com https://*.google-analytics.com https://www.googletagmanager.com https://graph.instagram.com https://*.cdninstagram.com https://*.fbcdn.net https://res.cloudinary.com https://www.paypal.com https://www.sandbox.paypal.com https://www.paypalobjects.com",
  "media-src 'self' blob: data: https:",
  "frame-src 'self' https://www.google.com https://www.instagram.com https://www.youtube.com https://www.youtube-nocookie.com https://www.paypal.com https://www.sandbox.paypal.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {},
  // Bundle next-mdx-remote with the app's React so blog bodies can be
  // compiled and rendered on the server (as an external package it loads a
  // second React copy and server rendering fails).
  transpilePackages: ["next-mdx-remote"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "th.bing.com" },
      { protocol: "https", hostname: "scontent.cdninstagram.com" },
      { protocol: "https", hostname: "instagram.fcai21-3.fna.fbcdn.net" },
      { protocol: "https", hostname: "scontent-hbe1-1.cdninstagram.com" },
      // Additional Instagram CDN patterns
      { protocol: "https", hostname: "scontent-*.cdninstagram.com" },
      { protocol: "https", hostname: "*.cdninstagram.com" },
      { protocol: "https", hostname: "video.cdninstagram.com" },
      { protocol: "https", hostname: "*.fbcdn.net" },
      { protocol: "https", hostname: "scontent.*.fna.fbcdn.net" },
      { protocol: 'https', hostname: 'images.unsplash.com', },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '1337',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
        port: '1337',
        pathname: '/uploads/**',
      },
      // Production Strapi URL
      {
        protocol: 'https',
        hostname: 'dashboard.zoeholidays.com',
        pathname: '/uploads/**',
      },
    ],
  },

  async headers() {
    return [
      ...withClusterVariants(noindexRoutes.map((source) => ({ source }))).map(({ source }) => ({
        source,
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
        ],
      })),
      {
        // Apply security headers to all routes
        source: "/:path*",
        headers: [
          // Security Headers
          {
            key: "X-DNS-Prefetch-Control",
            value: "on"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload"
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN"
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          // (No X-XSS-Protection: browsers dropped the XSS auditor; the CSP below replaces it.)
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin"
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()"
          },
          // Content Security Policy, report-only for now: violations show in
          // the browser console without blocking anything. Switch the key to
          // "Content-Security-Policy" once the console is clean on every page.
          // (No nonce on purpose: the ISR/static pages cannot carry a
          // per-request nonce, so a nonce-based policy would block Next's own
          // inline scripts. app/middleware.ts never ran because it is not in
          // the project root.)
          {
            key: "Content-Security-Policy-Report-Only",
            value: CONTENT_SECURITY_POLICY,
          },
          // (CORS headers are only needed on /api, see the next rule; pages are
          // same-origin.)
        ],
      },
      {
        // API Routes specific headers
        source: "/api/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: process.env.NODE_ENV === "production" ? "https://zoeholidays.com" : "http://localhost:3000"
          },
          {
            key: "Access-Control-Allow-Credentials",
            value: "true"
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization"
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,POST,PUT,PATCH,DELETE,OPTIONS"
          },
        ],
      },
      {
        // Cache static assets
        source: "/(.*)\\.(jpg|jpeg|png|gif|ico|svg|webp|woff|woff2|ttf|eot)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Cache JavaScript and CSS for a year, but only in production, where
      // their file names change with every build. The dev server reuses the
      // same names after edits, so a year-long cache there left browsers on
      // stale CSS (pages looked broken until a hard refresh).
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              source: "/_next/static/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
          ]
        : []),
    ];
  },

  // Performance optimizations
  compress: true,
  poweredByHeader: false,

  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },

  // SEO: resolve duplicate terms pages - /terms is the redundant copy
  async redirects() {
    return withClusterVariants([
      {
        source: "/terms",
        destination: "/terms-and-conditions",
        permanent: true,
      },
      // The CMS slug of this program changed after the live sitemap was built;
      // keep the old URL (listed in the sitemap, possibly indexed) working.
      {
        source: "/programs/10-days-royal-egypt-experience-nile-cruise-and-red-sea",
        destination: "/programs/10-days-royal-egypt-experience-nile-cruise-and-red-sea-1",
        permanent: true,
      },
      // The site has no accounts any more (inquiry-based). Old account URLs
      // go home; trip-planning URLs go to the inquiry form.
      // Internal links page that should never have been public.
      { source: "/seo-dashboard", destination: "/", permanent: true },
      // Developer demo that was publicly reachable.
      { source: "/placesTogo/services-demo", destination: "/placesTogo", permanent: true },
      ...[
        "/login",
        "/signup",
        "/forgot-password",
        "/reset-password",
        "/complete-profile",
        "/edit-profile",
        "/email-confirmation",
        "/wishlist",
        "/dashboard",
        "/me",
        "/invoices",
        "/invoices/:path*",
        "/invoice-demo",
      ].map((source) => ({ source, destination: "/", permanent: true })),
      { source: "/plan-your-trip", destination: "/contact", permanent: true },
      { source: "/plan-your-trip/:path*", destination: "/contact", permanent: true },
      { source: "/book-custom-trip/:path*", destination: "/contact", permanent: true },
    ]);
  },
};

// PWA Configuration
const pwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/fonts\.(?:gstatic)\.com\/.*/i,
      handler: "CacheFirst",
      options: {
        cacheName: "google-fonts-webfonts",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(?:googleapis)\.com\/.*/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "google-fonts-stylesheets",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 7 * 24 * 60 * 60, // 1 week
        },
      },
    },
    {
      urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-font-assets",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 7 * 24 * 60 * 60, // 1 week
        },
      },
    },
    {
      urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-image-assets",
        expiration: {
          maxEntries: 64,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\/_next\/image\?url=.+$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "next-image",
        expiration: {
          maxEntries: 64,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\.(?:mp4|webm|ogg|mp3|wav|flac|aac)$/i,
      handler: "CacheFirst",
      options: {
        rangeRequests: true,
        cacheName: "static-media-assets",
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\.(?:js)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-js-assets",
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\.(?:css|less)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-style-assets",
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\/_next\/data\/.+\/.+\.json$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "next-data",
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    {
      urlPattern: /\/api\/.*$/i,
      handler: "NetworkFirst",
      method: "GET",
      options: {
        cacheName: "apis",
        expiration: {
          maxEntries: 16,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
        networkTimeoutSeconds: 10, // Fallback to cache if network takes > 10s
      },
    },
    {
      urlPattern: ({ url }) => {
        const isSameOrigin = self.origin === url.origin;
        if (!isSameOrigin) return false;
        const pathname = url.pathname;
        // Exclude API routes and auth routes
        if (pathname.startsWith("/api/") || pathname.includes("/auth/")) return false;
        return true;
      },
      handler: "NetworkFirst",
      options: {
        cacheName: "pages",
        expiration: {
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
  ],
  fallbacks: {
    document: "/offline.html",
  },
});

export default pwaConfig(nextConfig);
