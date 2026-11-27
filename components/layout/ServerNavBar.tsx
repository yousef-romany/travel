import { getInspirationCategoriesOnce, getPlaceCategoriesOnce } from "@/lib/nav-data";
import type { InspirationCategoryData } from "@/type/inspiration";
import NavBar from "./NavBar";

type RawCategory = Record<string, any>;

/**
 * Keep only the fields the menus render (name, slug, description, one image
 * URL). The raw `populate=*` payload also carries every subcategory and full
 * article bodies, which were serialized into the RSC payload of every page
 * (~500KB per page).
 */
function navCategory(category: RawCategory): InspirationCategoryData {
  const image = category?.image;
  // Same priority as getImageUrl(): large > medium > small > thumbnail > original.
  const imageUrl =
    image?.formats?.large?.url ||
    image?.formats?.medium?.url ||
    image?.formats?.small?.url ||
    image?.formats?.thumbnail?.url ||
    image?.url;

  return {
    id: category?.id,
    documentId: category?.documentId,
    slug: category?.slug,
    categoryName: category?.categoryName,
    description: category?.description,
    image: imageUrl ? { url: imageUrl, alternativeText: image?.alternativeText ?? null } : null,
  } as unknown as InspirationCategoryData;
}

/**
 * Server component wrapper for NavBar that fetches navigation data server-side
 * This ensures navigation links are in the initial HTML for SEO
 */
export default async function ServerNavBar() {
  // Fetch both category types in parallel with error handling
  const [inspirationResult, placesResult] = await Promise.allSettled([
    getInspirationCategoriesOnce(),
    getPlaceCategoriesOnce(),
  ]);

  // Extract data with graceful fallbacks
  const inspirationCategories: RawCategory[] =
    inspirationResult.status === 'fulfilled' && inspirationResult.value?.data
      ? inspirationResult.value.data
      : [];

  const placesCategories: RawCategory[] =
    placesResult.status === 'fulfilled' && placesResult.value?.data
      ? placesResult.value.data
      : [];

  return (
    <NavBar
      inspirationCategories={inspirationCategories.map(navCategory)}
      placesCategories={placesCategories.map(navCategory)}
    />
  );
}
