"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export interface GalleryImage {
  src: string;
  alt: string;
}

/**
 * Trip photos the way booking sites show them: one large photo and four
 * small ones (a swipeable row on phones), and a full-screen viewer with
 * keyboard / button navigation.
 */
export function ProgramGallery({ images, title, viewAllLabel }: { images: GalleryImage[]; title: string; viewAllLabel: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const count = images.length;

  const show = (i: number) => {
    setIndex(i);
    setOpen(true);
  };
  const step = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  if (!count) return null;
  const [first, ...rest] = images;

  return (
    <>
      {/* Phones: swipe through the photos */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 scrollbar-hide md:hidden">
        {images.map((img, i) => (
          <button
            key={i}
            type="button"
            onClick={() => show(i)}
            className="relative aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl bg-muted"
            aria-label={`${viewAllLabel} (${i + 1}/${count})`}
          >
            <Image src={img.src} alt={img.alt} fill sizes="88vw" priority={i === 0} className="object-cover" />
          </button>
        ))}
      </div>

      {/* Tablet / desktop: 1 large + up to 4 small */}
      <div className="relative hidden h-[460px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl md:grid lg:h-[520px]">
        <button type="button" onClick={() => show(0)} className={`group relative overflow-hidden bg-muted ${rest.length ? "col-span-2 row-span-2" : "col-span-4 row-span-2"}`}>
          <Image src={first.src} alt={first.alt} fill priority sizes="(max-width: 1440px) 50vw, 700px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        </button>
        {rest.slice(0, 4).map((img, i) => (
          <button
            key={i}
            type="button"
            onClick={() => show(i + 1)}
            className={`group relative overflow-hidden bg-muted ${rest.length < 3 ? "col-span-2" : ""} ${rest.length === 1 ? "row-span-2" : ""}`}
          >
            <Image src={img.src} alt={img.alt} fill sizes="(max-width: 1440px) 25vw, 350px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => show(0)}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-black/70 px-4 py-2 text-sm font-semibold text-primary backdrop-blur-md transition-colors hover:bg-black/85"
        >
          <Images className="h-4 w-4" aria-hidden />
          {viewAllLabel} ({count})
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-6xl border-primary/20 bg-black/95 p-0 sm:rounded-3xl [&>button]:hidden">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
            <Image src={images[index].src} alt={images[index].alt} fill sizes="100vw" className="object-contain" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-primary hover:bg-black/80">
              <X className="h-5 w-5" />
            </button>
            {count > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2.5 text-primary hover:bg-black/80">
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2.5 text-primary hover:bg-black/80">
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto p-3 scrollbar-hide">
            {images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === index ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"}`}
                aria-label={`${i + 1}/${count}`}
              >
                <Image src={img.src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
