export const SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;
export type Sign = (typeof SIGNS)[number];

export const LISTENS = ["Morning", "Afternoon", "Evening", "Late night"] as const;
export type Listens = (typeof LISTENS)[number];

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** What the Wrapped "My Audio Twin" card says about the twin. */
export interface TwinCard {
  city: string | null;
  country: string | null;
  age: number | null;
  sign: Sign | null;
  listens: Listens | null;
  /** "YYYY-MM" */
  joinedYm: string | null;
}

/** The "How you're connected" screen — shared by both twins. */
export interface Connection {
  artists: [string, string] | null;
  genre: string | null;
  song: string | null;
  raw: string;
}

export interface Place {
  name: string;
  admin1?: string | null;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
}

export type ContactKind = "x" | "instagram" | "tiktok" | "discord" | "snapchat" | "email";
export type Contacts = Partial<Record<ContactKind, string>>;
