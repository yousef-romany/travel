/**
 * Pages live under app/(app)/[cluster]/ (country sites such as /de/...;
 * unprefixed URLs are rewritten to the "global" cluster by proxy.ts). The
 * navbar, footer and cluster context are in [cluster]/layout.tsx.
 */
export default function AppGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
