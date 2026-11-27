"use client";

import { Check, Hotel, BedDouble, Crown, Gem, Medal, Wallet } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  availableOptions,
  type AccommodationType,
  type PackagePricingSource,
  type PackageType,
} from "@/lib/package-pricing";

export const PACKAGE_META: Record<
  PackageType,
  { label: string; blurb: string; icon: typeof Crown; className: string }
> = {
  affordable: {
    label: "Affordable",
    blurb: "Best value, simple stays",
    icon: Wallet,
    className: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
  },
  silver: {
    label: "Silver",
    blurb: "Comfortable 3–4★ hotels",
    icon: Medal,
    className: "text-slate-500 bg-slate-100 dark:bg-slate-800/60",
  },
  gold: {
    label: "Gold",
    blurb: "Upscale 4–5★ hotels",
    icon: Crown,
    className: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
  },
  platinum: {
    label: "Platinum",
    blurb: "Luxury 5★ experience",
    icon: Gem,
    className: "text-violet-600 bg-violet-50 dark:bg-violet-950/40",
  },
};

export const ACCOMMODATION_LABEL: Record<AccommodationType, string> = {
  "with-hotel": "With hotel",
  "without-hotel": "Without hotel",
};

interface PackagePickerProps {
  program: PackagePricingSource;
  packageType: PackageType | null;
  accommodation: AccommodationType | null;
  onPackageChange: (value: PackageType) => void;
  onAccommodationChange: (value: AccommodationType) => void;
}

/** Package tier (Affordable/Silver/Gold/Platinum) + with/without hotel chooser. */
export default function PackagePicker({
  program,
  packageType,
  accommodation,
  onPackageChange,
  onAccommodationChange,
}: PackagePickerProps) {
  const { packages, accommodations } = availableOptions(program);
  if (packages.length === 0) return null;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>
          Package <span className="text-red-500">*</span>
        </Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3" role="radiogroup" aria-label="Package">
          {packages.map((p) => {
            const meta = PACKAGE_META[p];
            const Icon = meta.icon;
            const selected = packageType === p;
            return (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onPackageChange(p)}
                className={`relative flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/50 bg-card"
                }`}
              >
                {selected && <Check className="absolute top-2 right-2 h-4 w-4 text-primary" />}
                <span className={`rounded-full p-1.5 ${meta.className}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-semibold">{meta.label}</span>
                <span className="text-xs text-muted-foreground">{meta.blurb}</span>
              </button>
            );
          })}
        </div>
      </div>

      {accommodations.length > 0 && (
        <div className="space-y-2">
          <Label>
            Accommodation <span className="text-red-500">*</span>
          </Label>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Accommodation">
            {accommodations.map((a) => {
              const selected = accommodation === a;
              const Icon = a === "with-hotel" ? Hotel : BedDouble;
              return (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onAccommodationChange(a)}
                  className={`flex items-center gap-2 rounded-xl border p-3 transition-all ${
                    selected
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/50 bg-card"
                  }`}
                >
                  <Icon className="h-4 w-4 text-primary" />
                  <span className="font-medium">{ACCOMMODATION_LABEL[a]}</span>
                  {selected && <Check className="ml-auto h-4 w-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
