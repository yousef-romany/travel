import JsonLd from "./JsonLd";

/**
 * TouristAttraction for a Places to Go page: what the place is, where it is
 * (coordinates + city/region) and whether entry is free. Lets search engines
 * and AI assistants answer "where is X / is X free" from structured data.
 */
export default function TouristAttractionSchema({
  name,
  description,
  url,
  image,
  locality,
  region,
  lat,
  lng,
  price,
}: {
  name: string;
  description: string;
  /** Absolute URL of the page. */
  url: string;
  image?: string;
  locality?: string;
  region?: string;
  lat?: number | string | null;
  lng?: number | string | null;
  price?: number | null;
}) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  const hasGeo = Number.isFinite(latitude) && Number.isFinite(longitude) && (latitude !== 0 || longitude !== 0);
  const hasPrice = price !== undefined && price !== null && Number.isFinite(Number(price));

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    "@id": `${url}#place`,
    name,
    description,
    url,
    ...(image && { image }),
    address: {
      "@type": "PostalAddress",
      ...(locality && { addressLocality: locality }),
      ...(region && region !== locality && { addressRegion: region }),
      addressCountry: "EG",
    },
    ...(hasGeo && {
      geo: { "@type": "GeoCoordinates", latitude, longitude },
      hasMap: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
    }),
    ...(hasPrice && { isAccessibleForFree: Number(price) === 0 }),
    ...(region && { containedInPlace: { "@type": "Place", name: `${region}, Egypt` } }),
    touristType: ["Cultural tourism", "Sightseeing"],
  };

  return <JsonLd data={schema} id="place-schema" />;
}
