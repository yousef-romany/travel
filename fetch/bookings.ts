// src/fetch/bookings.ts
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "https://dashboard.zoeholidays.com";
// ✅ PAY-01: STRAPI_TOKEN removed from client — sensitive ops go through /api/* server routes

export interface BookingType {
  id: number;
  documentId: string;
  fullName: string;
  email: string;
  phone: string;
  numberOfTravelers: number;
  travelDate: string;
  specialRequests?: string;
  bookingStatus: "pending" | "confirmed" | "cancelled";
  totalAmount: number;
  bookingType?: "program" | "custom-trip" | "event";
  customTripName?: string;
  promoCodeId?: string;
  discountAmount?: number;
  finalPrice?: number;
  program?: {
    id: number;
    documentId: string;
    title: string;
    price: number;
    duration: number;
    Location?: string;
    images?: Array<{
      id: number;
      url: string;
      name: string;
    }>;
  };
  plan_trip?: {
    id: number;
    documentId: string;
    tripName: string;
    estimatedDuration: number;
    totalPrice: number;
    destinations?: Array<{
      title: string;
      location?: string;
      price: number;
    }>;
  };
  event?: {
    id: number;
    documentId: string;
    title: string;
    price?: number;
    location?: string;
    startDate?: string;
    endDate?: string;
    featuredImage?: {
      id: number;
      url: string;
      name: string;
    };
    gallery?: Array<{
      id: number;
      url: string;
      name: string;
    }>;
  };
  createdAt: string;
  updatedAt: string;
}

interface Meta {
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  };
}

export interface BookingsResponse {
  data: BookingType[];
  meta: Meta;
}

// Fetch all bookings for the current user
export const fetchUserBookings = async (
  userId?: string,
  authToken?: string | null
): Promise<BookingsResponse> => {
  try {
    // Build URL with proper deep population syntax for Strapi v5
    // Event has 'featuredImage' and 'gallery', not 'images'
    // plan_trip: Only populate safe fields (tripName, destinations, totalPrice, status, notes)
    // Do NOT populate: user (causes conflict), startDate/endDate (don't exist)
    let url = `${API_URL}/api/bookings?populate[program][populate][0]=images&populate[plan_trip][fields][0]=tripName&populate[plan_trip][fields][1]=destinations&populate[plan_trip][fields][2]=totalPrice&populate[plan_trip][fields][3]=status&populate[plan_trip][fields][4]=notes&populate[event][populate][0]=featuredImage&populate[event][populate][1]=gallery&sort[0]=createdAt:desc`;

    // If userId is provided, filter by user documentId
    if (userId) {
      url += `&filters[user][documentId][$eq]=${userId}`;
    }

    const response = await axios.get(url, {
      headers: {
        // User JWT only — no server token on client
        Authorization: `Bearer ${authToken}`,
      },
      timeout: 10000,
    });

    return response.data;
  } catch (error) {
    const axiosError = error as any;
    // Handle specific error types
    if (axiosError.code === 'ECONNREFUSED') {
      throw new Error("Unable to connect to the server. Please check if the backend is running.");
    }

    if (axiosError.response) {
      // Server responded with error status
      const status = axiosError.response.status;
      const message = axiosError.response.data?.error?.message || "An error occurred";

      if (status === 400) {
        throw new Error(`Invalid request: ${message}`);
      } else if (status === 401) {
        throw new Error("Unauthorized. Please log in again.");
      } else if (status === 403) {
        throw new Error("Access forbidden. You don't have permission to view these bookings.");
      } else if (status === 404) {
        throw new Error("Bookings not found.");
      } else if (status >= 500) {
        throw new Error("Server error. Please try again later.");
      }

      throw new Error(message);
    }

    if (axiosError.request) {
      // Request made but no response received
      throw new Error("No response from server. Please check your internet connection.");
    }

    // Generic error
    throw new Error("Failed to fetch bookings. Please try again.");
  }
};

// Create a new booking
export const createBooking = async (bookingData: {
  fullName: string;
  email: string;
  phone: string;
  numberOfTravelers: number;
  travelDate: string;
  specialRequests?: string;
  programId?: string;
  planTripId?: string;
  customTripName?: string;
  bookingType?: "program" | "custom-trip" | "event";
  userId?: string;
  totalAmount: number;
  promoCodeId?: string;
  discountAmount?: number;

  finalPrice?: number;
  selectedServices?: string[];
}, authToken?: string | null): Promise<{ data: BookingType }> => {
  try {
    const payload: Record<string, unknown> = {
      fullName: bookingData.fullName,
      email: bookingData.email,
      phone: bookingData.phone,
      numberOfTravelers: bookingData.numberOfTravelers,
      travelDate: bookingData.travelDate,
      specialRequests: bookingData.specialRequests,
      totalAmount: bookingData.totalAmount,
      bookingStatus: "pending",
      bookingType: bookingData.bookingType || "program",
      ...(bookingData.promoCodeId && { promoCode: bookingData.promoCodeId }),
      ...(bookingData.discountAmount && { discountAmount: bookingData.discountAmount }),
      ...(bookingData.finalPrice && { finalPrice: bookingData.finalPrice }),
      ...(bookingData.selectedServices && { selectedServices: bookingData.selectedServices }),
    };

    // Add custom trip name if provided
    if (bookingData.customTripName) {
      payload.customTripName = bookingData.customTripName;
    }

    // Add program relation if provided
    if (bookingData.programId) {
      payload.program = bookingData.programId;
    }

    // Add plan trip relation if provided
    if (bookingData.planTripId) {
      payload.plan_trip = bookingData.planTripId;
    }

    // Add user relation if provided
    if (bookingData.userId) {
      payload.user = bookingData.userId;
    }

    const response = await axios.post(
      `${API_URL}/api/bookings`,
      {
        data: payload,
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error: any) {
    throw error;
  }
};

// Fetch a single booking by ID
export const fetchBookingById = async (
  bookingId: string,
  authToken?: string | null
): Promise<{ data: BookingType }> => {
  try {
    const response = await axios.get(
      // ✅ PAY-03: Also populate user so success page can verify ownership
      `${API_URL}/api/bookings/${bookingId}?populate[program][populate][0]=images&populate[plan_trip][fields][0]=tripName&populate[plan_trip][fields][1]=totalPrice&populate[event][populate][0]=featuredImage&populate[user][fields][0]=id`,
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

// Update booking status
export const updateBookingStatus = async (
  bookingId: string,
  bookingStatus: "pending" | "confirmed" | "cancelled",
  authToken?: string | null
): Promise<{ data: BookingType }> => {
  try {
    const response = await axios.put(
      `${API_URL}/api/bookings/${bookingId}`,
      {
        data: { bookingStatus },
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error: any) {
    throw error;
  }
};

// Cancel booking with 24-hour policy check
export const cancelBooking = async (
  bookingId: string,
  bookingCreatedAt: string,
  authToken?: string | null
): Promise<{ data: BookingType }> => {
  try {
    // Check 24-hour cancellation policy
    const createdDate = new Date(bookingCreatedAt);
    const now = new Date();
    const hoursSinceCreation = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);

    if (hoursSinceCreation > 24) {
      throw new Error(
        "Cancellation period has expired. Bookings can only be cancelled within 24 hours of creation."
      );
    }

    // Update booking status to cancelled
    const bookingResponse = await updateBookingStatus(bookingId, "cancelled", authToken);

    // Also update related invoice status to cancelled
    try {
      const { updateInvoiceStatusByBookingId } = await import("@/fetch/invoices");
      await updateInvoiceStatusByBookingId(bookingId, "cancelled", authToken);
    } catch (invoiceError) {
      // Don't throw error here - booking cancellation should succeed even if invoice update fails
    }

    return bookingResponse;
  } catch (error) {
    throw error;
  }
};

// ✅ PAY-01: verifyBookingPayment now calls the Next.js API route (server-side STRAPI_TOKEN)
export const verifyBookingPayment = async (
  orderID: string,
  bookingData: {
    fullName: string;
    email: string;
    phone: string;
    numberOfTravelers: number;
    travelDate: string;
    specialRequests?: string;
    programId?: string;
    planTripId?: string;
    customTripName?: string;
    bookingType?: "program" | "custom-trip" | "event";
    userId?: string;
    totalAmount: number;
    promoCodeId?: string;
    discountAmount?: number;
    finalPrice?: number;
    selectedServices?: string[];
    packageType?: string | null;
    accommodationOption?: string | null;
    pricingDate?: string | null;
    pricingSeason?: string | null;
    pricePerPerson?: number;
    paymentMethod?: "full" | "partial";
    paypalAmount?: number;
    faceToFaceAmount?: number;
  }
): Promise<{ data: BookingType }> => {
  try {
    const payload: Record<string, unknown> = {
      fullName: bookingData.fullName,
      email: bookingData.email,
      phone: bookingData.phone,
      numberOfTravelers: bookingData.numberOfTravelers,
      travelDate: bookingData.travelDate,
      specialRequests: bookingData.specialRequests,
      totalAmount: bookingData.totalAmount,
      bookingStatus: "pending",
      bookingType: bookingData.bookingType || "program",
      ...(bookingData.promoCodeId && { promoCode: bookingData.promoCodeId }),
      ...(bookingData.discountAmount && { discountAmount: bookingData.discountAmount }),
      ...(bookingData.finalPrice && { finalPrice: bookingData.finalPrice }),
      ...(bookingData.selectedServices && { selectedServices: bookingData.selectedServices }),
      ...(bookingData.packageType && { packageType: bookingData.packageType }),
      ...(bookingData.accommodationOption && { accommodationOption: bookingData.accommodationOption }),
      ...(bookingData.pricingDate && { pricingDate: bookingData.pricingDate }),
      ...(bookingData.pricingSeason && { pricingSeason: bookingData.pricingSeason }),
      ...(bookingData.pricePerPerson && { pricePerPerson: bookingData.pricePerPerson }),
    };

    // The server re-prices the booking from these ids (programId / promoCodeId)
    // and strips them before saving; `program` / `promoCode` are the relations.
    if (bookingData.programId) {
      payload.program = bookingData.programId;
      payload.programId = bookingData.programId;
    }
    if (bookingData.promoCodeId) payload.promoCodeId = bookingData.promoCodeId;
    if (bookingData.paymentMethod) payload.paymentMethod = bookingData.paymentMethod;
    if (bookingData.paypalAmount) payload.paypalAmount = bookingData.paypalAmount;
    if (bookingData.faceToFaceAmount) payload.faceToFaceAmount = bookingData.faceToFaceAmount;
    if (bookingData.planTripId) payload.plan_trip = bookingData.planTripId;
    if (bookingData.userId) payload.user = bookingData.userId;
    if (bookingData.customTripName) payload.customTripName = bookingData.customTripName;

    // ✅ Calls /api/payments/verify — STRAPI_TOKEN stays on server
    const response = await axios.post(
      `/api/payments/verify`,
      { orderID, bookingData: payload },
      { headers: { "Content-Type": "application/json" } }
    );

    return response.data;
  } catch (error: any) {
    throw error;
  }
};

// ✅ PAY-01: validateBookingPrice now calls the Next.js API route
export const validateBookingPrice = async (
  expectedPrice: number,
  numberOfTravelers: number,
  programId?: string,
  eventId?: string,
  planTripId?: string,
  /** Program booking choices the server needs to quote the same total. */
  details?: {
    travelDate?: string;
    pricingDate?: string | null;
    packageType?: string | null;
    accommodationOption?: string | null;
    selectedServices?: string[];
    promoCodeId?: string;
    paymentMethod?: "full" | "partial";
  }
): Promise<{ valid: boolean; currentPrice: number; expectedPrice: number; message?: string }> => {
  try {
    const response = await axios.post(
      `/api/payments/validate`,
      { programId, eventId, planTripId, expectedPrice, numberOfTravelers, ...details },
      { headers: { "Content-Type": "application/json" } }
    );

    return response.data;
  } catch (error: any) {
    if (error.response?.status === 400) {
      return {
        valid: false,
        currentPrice: error.response?.data?.currentPrice || 0,
        expectedPrice: error.response?.data?.expectedPrice || expectedPrice,
        message: error.response?.data?.message || error.response?.data?.error?.message || 'Price validation failed',
      };
    }
    throw error;
  }
};
