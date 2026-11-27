import JsonLd from "./JsonLd";
import { plainText } from "@/lib/seo-config";

export interface TourOffer {
  /** Lowest per-person price shown on the page ("from $X"). */
  lowPrice: number;
  /** Highest per-person price of the current price lists. */
  highPrice: number;
  /** Number of priced options (package x accommodation x group size). */
  offerCount: number;
}

export interface TourReview {
  author: string;
  rating: number;
  reviewBody?: string;
  datePublished?: string;
}

interface TourPackageSchemaProps {
  name: string;
  description: string;
  image: string;
  /** Price range of the program; omitted from the schema when null. */
  offer?: TourOffer | null;
  /** @deprecated single price (legacy callers); use `offer`. 0 means "no price" and is not emitted. */
  price?: number;
  duration: number;
  location: string;
  /** Places the trip visits, in order (itinerary ItemList). */
  stops?: { name: string; url?: string; description?: string }[];
  /** Visitor reviews shown on the page; the aggregate rating is computed from them. */
  reviews?: TourReview[];
  /** @deprecated ignored: a manual rating is not an aggregate of real reviews. */
  rating?: number;
  /** @deprecated ignored, derived from `reviews`. */
  reviewCount?: number;
  url: string;
}

export default function TourPackageSchema({
  name,
  description,
  image,
  offer,
  price,
  duration,
  location,
  stops = [],
  reviews = [],
  url,
}: TourPackageSchemaProps) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zoeholidays.com";
  const pageUrl = url.startsWith("http") ? url : `${siteUrl}${url}`;
  const fullImageUrl = image.startsWith("http")
    ? image
    : `${process.env.NEXT_PUBLIC_STRAPI_URL}${image}`;

  // Never advertise a price of 0: a missing price means no offer at all.
  const range: TourOffer | null =
    offer && offer.lowPrice > 0
      ? offer
      : price && price > 0
        ? { lowPrice: price, highPrice: price, offerCount: 1 }
        : null;

  const offers = range
    ? range.highPrice > range.lowPrice
      ? {
          "@type": "AggregateOffer",
          "lowPrice": range.lowPrice,
          "highPrice": range.highPrice,
          "offerCount": range.offerCount,
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock",
          "url": pageUrl,
        }
      : {
          "@type": "Offer",
          "price": range.lowPrice,
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock",
          "url": pageUrl,
        }
    : undefined;

  const rated = reviews.filter((r) => Number(r.rating) >= 1 && Number(r.rating) <= 5);
  const average = rated.length ? rated.reduce((sum, r) => sum + Number(r.rating), 0) / rated.length : 0;

  const schema = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "name": name,
    "@id": `${pageUrl}#tour`,
    "description": plainText(description),
    "image": fullImageUrl,
    "url": pageUrl,
    "provider": {
      "@type": "TravelAgency",
      "name": "ZoeHoliday",
      "url": siteUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${siteUrl}/logo.png`,
      },
    },
    ...(offers && { "offers": offers }),
    "itinerary": {
      "@type": "ItemList",
      "name": `${name} Itinerary`,
      "description": `${duration} ${duration === 1 ? 'day' : 'days'} tour in ${location}`,
      // The stops in order, each linked to its guide page when there is one.
      ...(stops.length > 0
        ? {
            "numberOfItems": stops.length,
            "itemListElement": stops.map((stop, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "item": {
                "@type": "TouristAttraction",
                "name": stop.name,
                ...(stop.url && { "url": stop.url.startsWith("http") ? stop.url : `${siteUrl}${stop.url}` }),
                ...(stop.description && { "description": stop.description }),
              },
            })),
          }
        : { "numberOfItems": duration }),
    },
    "duration": `P${duration}D`, // ISO 8601 duration format
    "touristType": [
      "Family",
      "Individual",
      "Group"
    ],
    "touristDestination": {
      "@type": "TouristDestination",
      "name": location,
      "description": `Visit ${location} with ZoeHoliday`,
    },
    // Aggregate of the reviews shown on the page (not the manual CMS rating).
    ...(rated.length > 0 && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": average.toFixed(1),
        "bestRating": "5",
        "worstRating": "1",
        "ratingCount": rated.length,
        "reviewCount": rated.length,
      },
      "review": rated.map((r) => ({
        "@type": "Review",
        "author": { "@type": "Person", "name": r.author },
        "reviewRating": {
          "@type": "Rating",
          "ratingValue": Number(r.rating),
          "bestRating": 5,
          "worstRating": 1,
        },
        ...(r.reviewBody && { "reviewBody": r.reviewBody }),
        ...(r.datePublished && { "datePublished": r.datePublished }),
      })),
    }),
  };

  return <JsonLd data={schema} />;
}
