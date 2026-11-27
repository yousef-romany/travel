/**
 * Booking quote: trip price + add-on services - promo discount, and the split
 * between what is paid online now and what is paid face-to-face later.
 *
 * KEEP IN SYNC with `travel-backend/src/utils/booking-quote.ts` (identical copy). The server
 * recomputes this at `validate-price` / `verify-payment` time and stores the
 * server's numbers, so the client must use exactly the same rules.
 */

/** Share of the total paid online when the customer picks the partial plan. */
export const DEPOSIT_RATE = 0.3;

export type PaymentMethod = 'full' | 'partial';

export interface QuoteService {
  price: number | string | null | undefined;
  type?: 'per_person' | 'per_booking' | string | null;
}

export interface PromoRule {
  discountType: 'percentage' | 'fixed' | string;
  discountValue: number | string | null | undefined;
  maximumDiscount?: number | string | null;
}

export interface BookingQuote {
  tripTotal: number;
  servicesTotal: number;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  /** Charged online now (PayPal). */
  payNow: number;
  /** Paid face-to-face later (0 for full payment). */
  payLater: number;
}

export const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const servicesTotal = (services: QuoteService[] | null | undefined, travelers: number): number =>
  round2(
    (services || []).reduce(
      (sum, s) => sum + (s?.type === 'per_person' ? num(s.price) * travelers : num(s?.price)),
      0
    )
  );

/** Discount a promo gives on `subtotal` (percentage capped by maximumDiscount, never above subtotal). */
export const promoDiscount = (promo: PromoRule | null | undefined, subtotal: number): number => {
  if (!promo || subtotal <= 0) return 0;
  let discount =
    promo.discountType === 'percentage' ? (subtotal * num(promo.discountValue)) / 100 : num(promo.discountValue);
  const cap = num(promo.maximumDiscount);
  if (promo.discountType === 'percentage' && cap > 0) discount = Math.min(discount, cap);
  return round2(Math.min(discount, subtotal));
};

export const buildQuote = (input: {
  tripTotal: number;
  services?: QuoteService[] | null;
  numberOfTravelers: number;
  promo?: PromoRule | null;
  paymentMethod?: PaymentMethod | string | null;
}): BookingQuote => {
  const travelers = Math.max(Math.floor(Number(input.numberOfTravelers) || 1), 1);
  const tripTotal = round2(num(input.tripTotal));
  const extras = servicesTotal(input.services, travelers);
  const subtotal = round2(tripTotal + extras);
  const discount = promoDiscount(input.promo, subtotal);
  const total = round2(subtotal - discount);
  const paymentMethod: PaymentMethod = input.paymentMethod === 'partial' ? 'partial' : 'full';
  const payNow = paymentMethod === 'partial' ? round2(total * DEPOSIT_RATE) : total;
  return {
    tripTotal,
    servicesTotal: extras,
    subtotal,
    discount,
    total,
    paymentMethod,
    payNow,
    payLater: round2(total - payNow),
  };
};
