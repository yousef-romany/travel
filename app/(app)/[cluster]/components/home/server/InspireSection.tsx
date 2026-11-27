import Link from "@/components/ClusterLink";
import Image from "next/image";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getImageUrl } from "@/lib/utils";
import { inspireBlogPath, inspireCategoryPath } from "@/lib/links";
import { getT } from "@/lib/i18n/t";
import SectionHeading from "@/components/sections/SectionHeading";

interface InspireBlog {
  id: number;
  documentId: string;
  slug?: string;
  title: string;
  details?: string;
  image: any;
  inspire_category?: {
    documentId: string;
    slug?: string;
    categoryName: string;
  };
  inspire_subcategories?: Array<{
    documentId: string;
    slug?: string;
    categoryName: string;
    inspire_category?: {
      documentId: string;
      slug?: string;
      categoryName: string;
    };
  }>;
}

/** Latest stories from the travel journal; the whole card is the link. */
export default async function InspireSection({ blogs }: { blogs: InspireBlog[] }) {
  if (!blogs?.length) return null;
  const t = await getT();
  return (
    <section id="be-inspired" className="!w-full px-4 py-16 sm:px-6 sm:py-24 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow={t("home.inspireEyebrow")} title={t("home.inspireTitle")} subtitle={t("home.inspireSubtitle")} />

        {/* Centered row: looks complete with 1, 2 or 3 stories */}
        <div className="flex flex-wrap justify-center gap-6 lg:gap-8">
          {blogs.map((blog) => {
            const subCategory = blog.inspire_subcategories?.at(-1);
            const category = subCategory?.inspire_category ?? blog.inspire_category;
            const href =
              subCategory && category
                ? inspireBlogPath(category, subCategory, blog)
                : category
                  ? inspireCategoryPath(category)
                  : "/inspiration";
            const excerpt = blog.details?.replace(/<[^>]*>/g, "").replace(/[#*_>`]/g, "").trim();

            return (
              <article
                key={blog.id}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-22px)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <Image
                    src={getImageUrl(blog.image)}
                    alt={blog.image?.alternativeText || blog.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1440px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {category?.categoryName && (
                    <span className="absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                      {category.categoryName}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="mb-2 line-clamp-2 text-xl font-bold leading-snug text-foreground">
                    <Link href={href} className="after:absolute after:inset-0 after:content-['']">
                      {blog.title}
                    </Link>
                  </h3>
                  {excerpt && <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{excerpt}</p>}
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    {t("home.inspireRead")}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center sm:mt-14">
          <Link href="/inspiration">
            <Button
              variant="outline"
              size="lg"
              className="gap-3 rounded-full border-2 px-8 py-6 text-base font-semibold transition-all duration-300 hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <BookOpen className="h-5 w-5" aria-hidden />
              {t("home.viewAllStories")}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
