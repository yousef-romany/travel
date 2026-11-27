import { Metadata } from "next";
import AboutContent, { ABOUT_FAQS } from "./AboutContent";
import OrganizationSchema from "@/components/seo/OrganizationSchema";
import FAQSchema from "@/components/seo/FAQSchema";
import { DEFAULT_OG_IMAGE } from "@/lib/seo-config";

const pageMetadata: Metadata = {
  title: "About ZoeHoliday - Egypt Travel Experts",
  description: "Meet the local travel experts behind ZoeHoliday and learn how we create private Egypt tours, cultural experiences and tailor-made itineraries.",
  keywords: [
    "about ZoeHoliday", "Egypt tourism", "Egypt travel company", "Egyptian travel experts",
    "sustainable tourism Egypt", "Egyptian culture", "travel agency Egypt", "Egypt tour operators",
    "history of Egypt tourism", "ZoeHoliday story", "Egypt travel guides"
  ],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/about`,
  },
  openGraph: {
    title: "About ZoeHoliday - Egypt Travel Experts | ZoeHoliday",
    description: "Learn about ZoeHoliday, your trusted Egypt travel experts. Discover sustainable tourism and authentic Egyptian experiences.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/about`,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "About ZoeHoliday",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About ZoeHoliday - Egypt Travel Experts | ZoeHoliday",
    description: "Learn about ZoeHoliday, your trusted Egypt travel experts. Discover sustainable tourism and authentic Egyptian experiences.",
    images: [DEFAULT_OG_IMAGE],
    creator: "@zoeholiday",
  },
};

import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

export default async function AboutPage({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "About Us", item: "/about" }
        ]}
      />
      {/* The page is about the company: its details + the FAQ shown below */}
      <OrganizationSchema />
      <FAQSchema faqs={ABOUT_FAQS} />
      <AboutContent />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/about");
}
