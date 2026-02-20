import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { DayOfWeek, DAYS_OF_WEEK } from "@shared/schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCurrentDayOfWeek(): DayOfWeek {
  const jsDay = new Date().getDay();
  const dayMap: Record<number, DayOfWeek> = {
    0: "sunday",
    1: "monday",
    2: "tuesday",
    3: "wednesday",
    4: "thursday",
    5: "friday",
    6: "saturday",
  };
  return dayMap[jsDay];
}

export function getWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.floor(diff / oneWeek);
}

export function formatTime(time: string): string {
  if (!time) return "";
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

export function getOrderedDaysFromToday(): DayOfWeek[] {
  const today = getCurrentDayOfWeek();
  const todayIndex = DAYS_OF_WEEK.indexOf(today);
  const afterToday = DAYS_OF_WEEK.slice(todayIndex + 1);
  const beforeToday = DAYS_OF_WEEK.slice(0, todayIndex);
  return [...afterToday, ...beforeToday];
}

export type Platform = "ios" | "android" | "desktop";

export function getPlatform(): Platform {
  const ua = navigator.userAgent.toLowerCase();
  
  if (/iphone|ipad|ipod/.test(ua)) {
    return "ios";
  }
  
  if (/android/.test(ua)) {
    return "android";
  }
  
  return "desktop";
}

export function isIOS(): boolean {
  return getPlatform() === "ios";
}

export function isAndroid(): boolean {
  return getPlatform() === "android";
}

const STATE_ABBR_MAP: Record<string, string> = {
  "alabama": "AL", "alaska": "AK", "arizona": "AZ", "arkansas": "AR", "california": "CA",
  "colorado": "CO", "connecticut": "CT", "delaware": "DE", "florida": "FL", "georgia": "GA",
  "hawaii": "HI", "idaho": "ID", "illinois": "IL", "indiana": "IN", "iowa": "IA",
  "kansas": "KS", "kentucky": "KY", "louisiana": "LA", "maine": "ME", "maryland": "MD",
  "massachusetts": "MA", "michigan": "MI", "minnesota": "MN", "mississippi": "MS", "missouri": "MO",
  "montana": "MT", "nebraska": "NE", "nevada": "NV", "new hampshire": "NH", "new jersey": "NJ",
  "new mexico": "NM", "new york": "NY", "north carolina": "NC", "north dakota": "ND", "ohio": "OH",
  "oklahoma": "OK", "oregon": "OR", "pennsylvania": "PA", "rhode island": "RI", "south carolina": "SC",
  "south dakota": "SD", "tennessee": "TN", "texas": "TX", "utah": "UT", "vermont": "VT",
  "virginia": "VA", "washington": "WA", "west virginia": "WV", "wisconsin": "WI", "wyoming": "WY",
  "district of columbia": "DC",
};
const STATE_ABBRS = new Set(Object.values(STATE_ABBR_MAP));
const COUNTRY_NAMES = new Set(["united states", "usa", "us", "canada", "uk", "united kingdom"]);

function toStateAbbr(s: string): string | null {
  const upper = s.toUpperCase();
  if (STATE_ABBRS.has(upper)) return upper;
  return STATE_ABBR_MAP[s.toLowerCase()] || null;
}

export function shortenAddress(address: string | null | undefined, addressName?: string | null): string {
  if (addressName && addressName.trim()) {
    return addressName;
  }
  if (!address) return "Unknown";

  const parts = address.split(",").map(p => p.trim()).filter(Boolean);
  if (parts.length < 2) {
    return address.length > 25 ? address.substring(0, 25) + "..." : address;
  }

  const filtered = parts.filter(p => !COUNTRY_NAMES.has(p.toLowerCase().replace(/\.$/, "")));

  for (let i = filtered.length - 1; i >= 1; i--) {
    const segment = filtered[i].replace(/\d{5}(-\d{4})?/, "").trim();

    const stateAbbrMatch = segment.match(/^([A-Z]{2})$/);
    if (stateAbbrMatch && STATE_ABBRS.has(stateAbbrMatch[1])) {
      const city = filtered[i - 1].replace(/\d{5}(-\d{4})?/, "").trim();
      if (city) return `${city}, ${stateAbbrMatch[1]}`;
    }

    const stateAbbr = toStateAbbr(segment);
    if (stateAbbr) {
      const city = filtered[i - 1].replace(/\d{5}(-\d{4})?/, "").trim();
      if (city) return `${city}, ${stateAbbr}`;
    }

    const cityStateMatch = segment.match(/^(.+?)\s+([A-Z]{2})$/);
    if (cityStateMatch && STATE_ABBRS.has(cityStateMatch[2])) {
      return `${cityStateMatch[1]}, ${cityStateMatch[2]}`;
    }

    const cityStateNameMatch = segment.match(/^(.+?)\s+([\w\s]+?)$/);
    if (cityStateNameMatch) {
      const possibleState = toStateAbbr(cityStateNameMatch[2].trim());
      if (possibleState) {
        return `${cityStateNameMatch[1]}, ${possibleState}`;
      }
    }
  }

  if (filtered.length >= 3) {
    const city = filtered[filtered.length - 2].replace(/\d{5}(-\d{4})?/, "").trim();
    const state = filtered[filtered.length - 1].replace(/\d{5}(-\d{4})?/, "").trim();
    if (city && state) return `${city}, ${state}`;
  }

  if (filtered.length >= 2) {
    const last = filtered[filtered.length - 1].replace(/\d{5}(-\d{4})?/, "").trim();
    if (last) return last;
  }

  return filtered[0].length > 25 ? filtered[0].substring(0, 25) + "..." : filtered[0];
}
