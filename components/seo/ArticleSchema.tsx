import JsonLd from "./JsonLd";

interface ArticleSchemaProps {
    headline: string;
    description: string;
    image: string;
    datePublished: string;
    dateModified?: string;
    authorName?: string;
    url: string;
    keywords?: string[];
    /** @id of the entity the article is about (e.g. a TouristAttraction). */
    aboutId?: string;
}

export default function ArticleSchema({
    headline,
    description,
    image,
    datePublished,
    dateModified,
    authorName = "ZoeHoliday Editorial Team",
    url,
    keywords = [],
    aboutId,
}: ArticleSchemaProps) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zoeholidays.com";
    const fullImageUrl = image.startsWith("http")
        ? image
        : `${process.env.NEXT_PUBLIC_STRAPI_URL}${image}`;

    const schema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": headline,
        "description": description,
        "image": fullImageUrl,
        "datePublished": datePublished,
        "dateModified": dateModified || datePublished,
        // The byline is the company's editorial team, not a person.
        "author": {
            "@type": "Organization",
            "name": authorName,
            "url": siteUrl,
        },
        "publisher": {
            "@type": "Organization",
            "name": "ZoeHoliday",
            "url": siteUrl,
            "logo": {
                "@type": "ImageObject",
                "url": `${siteUrl}/logo.png`,
            },
        },
        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": `${siteUrl}${url}`,
        },
        "keywords": keywords.join(", "),
        ...(aboutId && { "about": { "@id": aboutId } }),
    };

    return <JsonLd data={schema} />;
}
