import { Metadata } from "next";
import Content from "./TERMSANDCONDITIONSContent";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Terms and Conditions",
  description: "Read ZoeHoliday's terms and conditions for using our services, booking policies, cancellation rules, and legal agreements.",
  keywords: ["terms and conditions", "booking policy", "cancellation policy", "ZoeHoliday terms", "travel agreement", "refund policy"],
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/terms-and-conditions`,
  },
  openGraph: {
    title: "Terms and Conditions | ZoeHoliday",
    description: "Read ZoeHoliday's terms and conditions for using our services.",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/terms-and-conditions`,
  },
  twitter: {
    card: "summary",
    title: "Terms and Conditions | ZoeHoliday",
    description: "Read ZoeHoliday's terms and conditions for using our services.",
  },
};

export default async function TermsandconditionsPage({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" },
          { name: "Terms and Conditions", item: "/terms-and-conditions" }
        ]}
      />
      <Content />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/terms-and-conditions");
}
