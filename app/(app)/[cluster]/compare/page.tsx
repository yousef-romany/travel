import { Metadata } from "next";
import CompareContent from "./CompareContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Compare Tour Programs",
  description: "Compare different Egypt tour packages side-by-side. Analyze prices, durations, ratings, and features to find your perfect Egyptian vacation.",
  keywords: ["compare tours Egypt", "Egypt tour comparison", "travel package comparison", "best Egypt tours", "tour price comparison"],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/compare`,
  },
  openGraph: {
    title: "Compare Tour Programs | ZoeHoliday",
    description: "Compare different Egypt tour packages side-by-side to find your perfect vacation.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/compare`,
  },
  twitter: {
    card: "summary_large_image",
    title: "Compare Tour Programs | ZoeHoliday",
    description: "Compare different Egypt tour packages side-by-side.",
    creator: "@zoeholiday",
  },
};

export default async function ComparePage({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Compare", item: "/compare" }
        ]}
      />
      <CompareContent />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/compare");
}
