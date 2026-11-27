import Footer, { type FooterDestination } from "@/components/layout/Footer";
import { getPlaceCategoriesOnce } from "@/lib/nav-data";
import ServerNavBar from "@/components/layout/ServerNavBar";
import { ClusterProvider } from "@/components/ClusterProvider";
import { GLOBAL_SLUG } from "@/lib/i18n/config";
import { getClusters } from "@/lib/i18n/clusters";
import { setPageCluster } from "@/lib/i18n/request-store";
import { getSiteTexts } from "@/lib/i18n/t";
import { makeT } from "@/lib/i18n/en";
import { getActiveSeason } from "@/lib/seasonal-server";
import SeasonalLayer from "@/components/seasonal/SeasonalLayer";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ cluster: string }>;
}>;

export async function generateStaticParams() {
  const clusters = await getClusters();
  return [{ cluster: GLOBAL_SLUG }, ...clusters.map((c) => ({ cluster: c.slug }))];
}

/** Destination links for the footer, by slug (empty when Strapi is unreachable). */
async function footerDestinations(): Promise<FooterDestination[]> {
  try {
    const data = await getPlaceCategoriesOnce();
    return ((data?.data || []) as { slug?: string | null; categoryName?: string | null }[])
      .filter((c) => c?.categoryName)
      .slice(0, 12)
      .map((c) => ({ name: String(c.categoryName), category: { slug: c.slug ?? null, categoryName: c.categoryName ?? null } }));
  } catch {
    return [];
  }
}

export default async function ClusterLayout({ children, params }: Props) {
  const cluster = await setPageCluster(params);
  const [clusters, texts, destinations, season] = await Promise.all([
    getClusters(),
    getSiteTexts(cluster.language),
    footerDestinations(),
    getActiveSeason(cluster.slug, cluster.language),
  ]);
  const t = makeT(texts);
  const options = clusters.map(({ slug, name, language, hreflang }) => ({ slug, name, language, hreflang }));

  return (
    <ClusterProvider cluster={cluster} clusters={options} texts={texts}>
      <ServerNavBar />
      {/* Seasonal mood (Christmas, Ramadan, ...) managed in Strapi; preview any with ?season=… */}
      <SeasonalLayer
        season={season}
        topOffset={70}
        labels={{ pause: t("season.pause"), play: t("season.play"), dismiss: t("season.dismiss") }}
      />
      <div lang={cluster.language} className="flex flex-col min-h-screen">
        <main className="flex-1 w-full">{children}</main>
        <Footer destinations={destinations} />
      </div>
    </ClusterProvider>
  );
}
