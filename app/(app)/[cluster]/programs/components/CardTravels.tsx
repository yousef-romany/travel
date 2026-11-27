"use client";
import { useT } from "@/components/ClusterProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Clock } from "lucide-react";
import { ProgramCarousel } from "./ProgramCarousel";
import { memo } from "react";
import Link from "@/components/ClusterLink";
import { CompareButton } from "@/components/programs/CompareButton";
import { trackCardClick, trackExploreClick } from "@/lib/analytics";
import { getImageUrl } from "@/lib/utils";
import { programPath } from "@/lib/links";

interface MediaFormat {
  url: string;
  width: number;
  height: number;
}

interface Media {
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

interface CardTravelsProps {
  id: number;
  documentId: string;
  slug?: string;
  images: Media[];
  title: string;
  descraption: string;
  Location: string;
  duration: number;
  price: number;
  rating: number;
  overView: string;
  status?: "best-seller" | "new" | "popular" | "limited-offer";
}

const CardTravels = ({
  id,
  documentId,
  slug,
  images,
  title,
  descraption,
  Location,
  duration,
  price,
  rating,
  status,
}: CardTravelsProps) => {
  const t = useT();
  // Real <a href> links (not router.push) so crawlers can follow them.
  const href = programPath({ slug, documentId });

  const handleViewDetails = () => {
    trackCardClick("Travel Program", title, documentId);
    trackExploreClick("Program", title, documentId);
  };

  return (
    <Card data-season-accent="card" className="group flex flex-col overflow-hidden border-primary/20 bg-gradient-to-br from-card to-card/50 hover:shadow-2xl hover:-translate-y-2 hover:border-primary/50 transition-all duration-300">
      <CardHeader className="p-0 relative">
        {images && <ProgramCarousel images={images} />}

        {/* Status Badge */}
        {status && (
          <Badge className={`absolute top-3 right-3 backdrop-blur-sm shadow-lg border-0 z-20 ${status === 'best-seller' ? 'bg-gradient-to-r from-yellow-500 to-amber-600' :
            status === 'new' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
              status === 'popular' ? 'bg-gradient-to-r from-purple-500 to-indigo-600' :
                'bg-gradient-to-r from-primary to-blue-600'
            }`}>
            {status === 'best-seller' ? 'Best Seller' :
              status === 'new' ? 'New Arrival' :
                status === 'popular' ? 'Popular' :
                  status === 'limited-offer' ? 'Limited Offer' : status}
          </Badge>
        )}

        {/* Rating Badge */}
        <Badge className="absolute top-3 left-3 bg-gradient-to-r from-primary to-amber-600 text-white backdrop-blur-sm shadow-lg border-0">
          <Star className="w-3 h-3 mr-1 fill-current" />
          {Number(rating).toFixed(1)}
        </Badge>
      </CardHeader>

      <CardContent className="flex-grow pt-5 space-y-4">
        <CardTitle className="text-xl line-clamp-2 group-hover:text-primary transition-colors duration-200 font-bold">
          <Link href={href} onClick={handleViewDetails}>
            {title}
          </Link>
        </CardTitle>
        <CardDescription className="line-clamp-2 text-base leading-relaxed">
          {descraption}
        </CardDescription>

        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-primary/10 rounded-lg">
              <MapPin className="w-4 h-4 text-primary" />
            </div>
            <span className="text-muted-foreground font-medium">{Location}</span>
          </div>

          {duration > 0 && (
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-500/10 rounded-lg">
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <span className="text-muted-foreground font-medium">
                {duration} {duration === 1 ? t("program.day") : t("program.days")}
              </span>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-primary/10">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-brand-gradient">
              ${Number(price)}
            </span>
            <span className="text-sm text-muted-foreground font-medium">/ {t("program.perPerson")}</span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-0 pb-5 flex flex-col gap-2">
        <Button
          asChild
          className="w-full bg-gradient-to-r from-primary to-amber-600 hover:from-primary/90 hover:to-amber-600/90 text-white shadow-lg transition-all duration-200 hover:scale-105 font-semibold"
        >
          <Link href={href} onClick={handleViewDetails}>
            {t("program.viewDetails")}
          </Link>
        </Button>
        <CompareButton
          program={{
            id,
            documentId,
            title,
            price,
            duration,
            Location,
            rating,
            descraption,
            imageUrl: images && images.length > 0 ? getImageUrl(images[0]) : undefined
          }}
          variant="outline"
          size="default"
        />
      </CardFooter>
    </Card>
  );
};

export default memo(CardTravels);