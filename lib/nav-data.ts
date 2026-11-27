import { cache } from "react";
import { fetchInspirationCategories } from "@/fetch/category";
import { fetchPlaceToGoCategories } from "@/fetch/placesToGo";

/**
 * Category lists used by the layout chrome (NavBar, Footer), fetched once per
 * server render instead of once per component (fewer Strapi requests, notably
 * during `next build`, which renders many pages in parallel).
 */
export const getInspirationCategoriesOnce = cache(() => fetchInspirationCategories());
export const getPlaceCategoriesOnce = cache(() => fetchPlaceToGoCategories());
