
import { Metadata } from "next";
import WebPageSchema from "@/components/seo/WebPageSchema";
import FAQSchema from "@/components/seo/FAQSchema";
import VideoSchema from "@/components/seo/VideoSchema";
import HeroSection from "./components/home/server/HeroSection";
import InspireSection from "./components/home/server/InspireSection";
import PlacesSection from "./components/home/server/PlacesSection";
import ProgramsSection from "./components/home/server/ProgramsSection";
import HowItWorksSection from "./components/home/server/HowItWorksSection";
import FaqSection from "./components/home/server/FaqSection";
import FinalCtaSection from "@/components/sections/FinalCtaSection";
import TestimonialsSection from "./components/home/server/TestimonialsSection";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { fetchHomePageData } from "@/fetch/homepage";
import { fetchApprovedTestimonials } from "@/fetch/testimonials";
import OrganizationSchema from "@/components/seo/OrganizationSchema";
import WebSiteSchema from "@/components/seo/WebSiteSchema";
import { DEFAULT_OG_IMAGE } from "@/lib/seo-config";
import { setPageCluster } from "@/lib/i18n/request-store";
import { clusterSeo } from "@/lib/i18n/seo";

const pageMetadata: Metadata = {
  title: "Egypt Tours & Tailor-Made Travel",
  description: "Explore Egypt with local experts. Book private Pyramids tours, Nile cruises, Luxor experiences and tailor-made travel packages with ZoeHoliday.",
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://zoeholidays.com'}/`,
  },
  openGraph: {
    title: "Egypt Tours & Packages | Pyramids, Nile Cruises & Temples | ZoeHoliday",
    description: "Visit Egypt's Pyramids, Luxor temples, Nile cruises & Red Sea. Best time: October-April. Expert guides, custom tours, 24/7 support. Book your adventure with ZoeHoliday!",
    type: "website",
    url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://zoeholidays.com"}/`,
    siteName: "ZoeHoliday - Egypt Travel & Tours",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "ZoeHoliday Egypt Tours - Pyramids of Giza, Nile River Cruises, Luxor Temples and Red Sea Adventures",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Egypt Tours & Travel Packages | Pyramids, Nile & Temples | ZoeHoliday",
    description: "Explore Egypt's Pyramids, Nile cruises & temples. Best time: October-April. Expert guides, custom tours. Book with ZoeHoliday!",
    images: [DEFAULT_OG_IMAGE],
    creator: "@zoeholiday",
  },
};

// Common FAQs for Egypt travel
const faqs = [
  {
    question: "What is the best time to visit Egypt?",
    answer: "The best time to visit Egypt is from October to April when temperatures are cooler and more comfortable for sightseeing. December and January are peak tourist months with ideal weather for exploring pyramids, temples, and other attractions."
  },
  {
    question: "Do I need a visa to visit Egypt?",
    answer: "Most visitors need a visa to enter Egypt. You can obtain a visa on arrival at Egyptian airports or apply for an e-visa before your trip. Check with your local Egyptian embassy for specific requirements based on your nationality."
  },
  {
    question: "What should I wear when visiting Egypt?",
    answer: "Egypt is a conservative country. It's recommended to dress modestly, especially when visiting religious sites. Light, breathable clothing is ideal due to the warm climate. Women should cover shoulders and knees, and men should avoid shorts in religious areas."
  },
  {
    question: "Is Egypt safe for tourists?",
    answer: "Egypt is generally safe for tourists, especially in major tourist areas like Cairo, Luxor, Aswan, and the Red Sea resorts. Always follow local advice, stay in well-known tourist areas, and book tours with reputable companies like zoeholidays."
  },
  {
    question: "What are the must-see attractions in Egypt?",
    answer: "Top attractions include the Pyramids of Giza and Sphinx, Egyptian Museum in Cairo, Luxor Temple and Karnak Temple, Valley of the Kings, Abu Simbel temples, and a Nile River cruise. The Red Sea resorts also offer excellent diving and beach activities."
  }
];

export default async function Home({ params: clusterParams }: { params: Promise<{ cluster: string }> }) {
  await setPageCluster(clusterParams);
  // Fetch data server-side for SEO
  const [homepageData, testimonialsData] = await Promise.allSettled([
    fetchHomePageData(),
    fetchApprovedTestimonials(6),
  ]);

  const data = homepageData.status === 'fulfilled' ? homepageData.value : {
    inspireBlogs: [],
    placeCategories: [],
    programs: [],
    instagramPosts: [],
  };

  const testimonials = testimonialsData.status === 'fulfilled' && testimonialsData.value?.data
    ? testimonialsData.value.data
    : [];

  return (
    <div className="!w-full flex-1">
      {/* SEO Schemas */}
      <OrganizationSchema />
      <WebSiteSchema />
      <WebPageSchema
        name="ZoeHoliday - Egypt Travel & Tours"
        description="Discover the magic of Egypt with zoeholidays. Experience 7,000 years of history, culture, and adventure with our curated travel packages."
        url="/"
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", item: "/" }
        ]}
      />
      <FAQSchema faqs={faqs} />
      <VideoSchema
        name="Discover Egypt - Immersive Travel Experience"
        description="Experience the breathtaking beauty of Egypt through immersive video showcasing ancient pyramids, Nile River cruises, historic temples, and vibrant culture. Watch stunning footage of Egypt's unmatched diversity and rich heritage."
        thumbnailUrl={DEFAULT_OG_IMAGE}
        contentUrl="https://res.cloudinary.com/dir8ao2mt/video/upload/v1763922614/Egypt_Unmatched_Diversity_fbtjmf.mp4"
        duration="PT45S"
      />

      {/* Main Content - Server-Rendered for SEO. Sections render on the
          server (not behind LazySection) so their links and text are in the
          initial HTML; content-visibility keeps offscreen rendering cheap. */}
      <HeroSection />

      {/* Order: what we offer → how booking works → where → proof → ideas → answers → act */}
      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <ProgramsSection programs={data.programs} />
      </div>

      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_700px]">
        <HowItWorksSection />
      </div>

      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <PlacesSection categories={data.placeCategories} />
      </div>

      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_700px]">
        <TestimonialsSection testimonials={testimonials} />
      </div>

      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_800px]">
        <InspireSection blogs={data.inspireBlogs} />
      </div>

      <div className="[content-visibility:auto] [contain-intrinsic-size:auto_700px]">
        <FaqSection faqs={faqs} />
      </div>

      <FinalCtaSection />
    </div>
  );
}

// Revalidate page every 30 minutes
export const revalidate = 1800; // 30 minutes in seconds

export async function generateMetadata({ params }: { params: Promise<{ cluster: string }> }): Promise<Metadata> {
  await setPageCluster(params);
  return clusterSeo(pageMetadata, "/");
}
