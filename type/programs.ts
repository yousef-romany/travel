import type { GroupTier } from "@/lib/tiered-pricing";
import type { PackageRate, PricingSeason, PackageType } from "@/lib/package-pricing";

/** Hotel included in the tour price for one package. */
export interface AccommodationOption {
  id?: number;
  packageType: PackageType;
  hotelName: string;
  city?: string | null;
  stars?: number | null;
  nights?: number | null;
  roomType?: string | null;
  boardBasis?: string | null;
  description?: string | null;
  image?: Media | null;
}

export interface PackagePricingFields {
  package_rates?: PackageRate[] | null;
  seasonal_prices?: PricingSeason[] | null;
  accommodations?: AccommodationOption[] | null;
}

export interface ContentStep {
  title: string;
  /** Steps are Places to Go articles: their slug and body. */
  slug?: string;
  documentId?: string;
  details?: string;
  imageUrl?: string;
  image?: Media;
  price?: number;
  description?: string;
  place_to_go_subcategories?: {
    id: number;
    documentId: string;
    slug?: string;
    categoryName: string;
    image?: Media;
    place_to_go_categories?: {
      id: number;
      documentId: string;
      slug?: string;
      categoryName: string;
    }[];
  }[];
}

export interface dataTypeCardTravel extends PackagePricingFields {
  Location?: string;
  content_steps?: ContentStep[];
  createdAt?: string;
  descraption?: string;
  documentId?: string;
  duration?: string;
  group_tiers?: GroupTier[];
  tripType?: "single-day" | "multi-day";
  startTime?: string;
  endTime?: string;
  meetingPoint?: string;
  departureLocation?: string;
  returnLocation?: string;
  excludes?: { id: number; title: string }[];
  id?: number;
  images?: { id: number; title: string; imageUrl: string }[];
  includes?: { id: number; title: string }[];
  overView?: string;
  price?: string;
  publishedAt?: string;
  rating?: string;
  slug?: string;
  title?: string;
  updatedAt?: string;
}


// src/type/programs.ts


interface MediaFormat {
  url: string;
  width: number;
  height: number;
}

export interface Service {
  id: number;
  documentId: string;
  name: string;
  price: number;
  type: "per_person" | "per_booking";
  description?: string;
  icon?: string;
  image?: Media;
}

export interface Media {
  id: number;
  name: string;
  url: string;
  formats?: {
    thumbnail?: MediaFormat;
    small?: MediaFormat;
    medium?: MediaFormat;
    large?: MediaFormat;
  };
}

export interface ProgramType {
  id: number;
  documentId: string;
  slug?: string;
  title: string;
  descraption: string;
  Location: string;
  duration: number;
  price: number;
  rating: number;
  group_tiers?: GroupTier[];

  overView: string;
  images: Media[];
  services?: Service[];
  status?: "best-seller" | "new" | "popular" | "limited-offer";
}