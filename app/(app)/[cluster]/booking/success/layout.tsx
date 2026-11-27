import type { Metadata } from "next";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Booking confirmed",
  robots: { index: false, follow: false },
};

export default function BookingSuccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/booking/success");
}
