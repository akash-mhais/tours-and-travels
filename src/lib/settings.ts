// Site-wide settings live in the `site_settings` table as JSON documents.
// These types describe each document; DEFAULT_SETTINGS fills any gaps.

export type CompanySettings = {
  name: string;
  shortName: string;
  tagline: string;
  phone: string;
  altPhone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapUrl: string;
  hours: string;
  facebook: string;
  instagram: string;
  youtube: string;
  bookingPrefix: string;
};

export type BookingPolicy = {
  airportFreeWaitingMinutes: number;
  railwayFreeWaitingMinutes: number;
  advancePercent: number;
  cancellation: string;
  notes: string[];
};

export type PaymentSettings = {
  upiId: string;
  payeeName: string;
  acceptedMethods: string[];
  note: string;
};

export type SiteSettings = {
  company: CompanySettings;
  bookingPolicy: BookingPolicy;
  payment: PaymentSettings;
};

export const SETTING_KEYS = {
  company: "company",
  bookingPolicy: "booking_policy",
  payment: "payment",
} as const;

export const DEFAULT_SETTINGS: SiteSettings = {
  company: {
    name: "Sai Sarthi Tours & Travels",
    shortName: "Sai Sarthi",
    tagline: "Shirdi's own cabs for darshan, sightseeing and outstation travel",
    phone: "+91 90000 00000",
    altPhone: "",
    whatsapp: "+91 90000 00000",
    email: "bookings@example.com",
    address: "Near Sai Baba Temple, Pimpalwadi Road, Shirdi, Maharashtra 423109",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=19.7662,74.4770",
    hours: "Open every day, 5:00 am – 11:00 pm",
    facebook: "",
    instagram: "",
    youtube: "",
    bookingPrefix: "SS",
  },
  bookingPolicy: {
    airportFreeWaitingMinutes: 45,
    railwayFreeWaitingMinutes: 20,
    advancePercent: 20,
    cancellation:
      "Free cancellation up to 24 hours before pickup. Later cancellations may forfeit the advance.",
    notes: [
      "Fares shown are estimates. The final fare is confirmed by our team before the trip.",
      "Toll, parking and state permit charges are payable as per actuals unless stated as included.",
      "Extra kilometres and extra hours are billed at the vehicle's listed rates.",
      "AC may be switched off on steep ghat sections.",
    ],
  },
  payment: {
    upiId: "",
    payeeName: "",
    acceptedMethods: ["Cash", "UPI", "Bank transfer"],
    note: "Pay the advance after we confirm your booking; the balance is paid to the driver at the end of the trip.",
  },
};
