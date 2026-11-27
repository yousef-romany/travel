"use client";

import Image from "next/image";
import { Hotel, MapPin, Moon, Star, Utensils, BedDouble } from "lucide-react";
import { getImageUrl } from "@/lib/utils";
import { PACKAGE_TYPES } from "@/lib/package-pricing";
import { PACKAGE_META } from "@/components/programs/PackagePicker";
import type { AccommodationOption } from "@/type/programs";

/** "Included accommodation options in the tour price", grouped by package. */
export default function AccommodationOptions({ options }: { options?: AccommodationOption[] | null }) {
  const list = (options || []).filter((o) => o?.hotelName);
  if (list.length === 0) return null;

  const groups = PACKAGE_TYPES.map((p) => ({ p, hotels: list.filter((o) => o.packageType === p) })).filter(
    (g) => g.hotels.length > 0
  );

  return (
    <div className="bg-gradient-to-br from-card to-card/50 border border-primary/20 rounded-2xl p-6 md:p-8 shadow-xl">
      <h2 className="text-3xl font-bold mb-2 flex items-center gap-2">
        <Hotel className="h-7 w-7 text-primary" aria-hidden="true" />
        <span className="text-brand-gradient">
          Accommodation
        </span>
      </h2>
      <p className="text-sm text-muted-foreground mb-6">
        Hotel options included in the tour price, by package.
      </p>

      <div className="space-y-8">
        {groups.map(({ p, hotels }) => {
          const meta = PACKAGE_META[p];
          const Icon = meta.icon;
          return (
            <div key={p}>
              <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <span className={`rounded-full p-1.5 ${meta.className}`}>
                  <Icon className="h-4 w-4" />
                </span>
                {meta.label} package
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {hotels.map((h, i) => {
                  const img = h.image ? getImageUrl(h.image as any) : null;
                  return (
                    <div key={h.id ?? `${p}-${i}`} className="flex gap-4 rounded-xl border bg-background/50 p-4">
                      {img && (
                        <div className="relative h-24 w-28 flex-shrink-0 overflow-hidden rounded-lg">
                          <Image src={img} alt={h.hotelName} fill sizes="112px" className="object-cover" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">{h.hotelName}</p>
                        {h.stars ? (
                          <div className="flex" aria-label={`${h.stars} stars`}>
                            {Array.from({ length: h.stars }).map((_, s) => (
                              <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        ) : null}
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {h.city && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {h.city}
                            </span>
                          )}
                          {h.nights ? (
                            <span className="flex items-center gap-1">
                              <Moon className="h-3 w-3" />
                              {h.nights} night{h.nights !== 1 ? "s" : ""}
                            </span>
                          ) : null}
                          {h.roomType && (
                            <span className="flex items-center gap-1">
                              <BedDouble className="h-3 w-3" />
                              {h.roomType}
                            </span>
                          )}
                          {h.boardBasis && (
                            <span className="flex items-center gap-1">
                              <Utensils className="h-3 w-3" />
                              {h.boardBasis}
                            </span>
                          )}
                        </div>
                        {h.description && <p className="text-sm text-muted-foreground">{h.description}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
