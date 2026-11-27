import type { Metadata } from "next";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Request This Trip",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function BookLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata);
}
