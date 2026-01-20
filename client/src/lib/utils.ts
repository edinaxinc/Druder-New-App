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
    6: "sunday",
  };
  return dayMap[jsDay];
}

export function isWeekend(): boolean {
  const jsDay = new Date().getDay();
  return jsDay === 6;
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
  // On Saturday (day off), show all days starting from Sunday
  if (isWeekend()) {
    return [...DAYS_OF_WEEK]; // Sunday through Friday
  }
  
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
