import { Metadata } from "next";
import Content from "./PRIVACYPOLICYContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how ZoeHoliday collects, uses, and protects your personal information. Read our comprehensive privacy policy for transparency and security.",
  keywords: ["privacy policy", "data protection", "user privacy", "ZoeHoliday privacy", "GDPR compliance", "data security"],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/privacy-policy`,
  },
  openGraph: {
    title: "Privacy Policy | ZoeHoliday",
    description: "Learn how ZoeHoliday collects, uses, and protects your personal information.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/privacy-policy`,
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy | ZoeHoliday",
    description: "Learn how ZoeHoliday collects, uses, and protects your personal information.",
  },
};

export default async function PrivacypolicyPage({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Privacy Policy", item: "/privacy-policy" }
        ]}
      />
      <Content />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/privacy-policy");
}
