import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatHour(hour: number) {
  const normalized = ((hour % 24) + 24) % 24;
  const suffix = normalized >= 12 ? "PM" : "AM";
  const displayHour = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${displayHour.toString().padStart(2, "0")}:00 ${suffix}`;
}

export function formatSlotRange(startHour: number, durationHours: number) {
  return `${formatHour(startHour)} – ${formatHour(startHour + durationHours)}`;
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function isWeekendDate(dateStr: string): boolean {
  const day = getDayOfWeekFromDateStr(dateStr);
  return day === 0 || day === 6;
}

export function isPeakHour(
  dateStr: string,
  hour: number,
  peakStartHour: number,
  peakEndHour: number,
  weekendPeakEnabled: boolean
): boolean {
  if (weekendPeakEnabled && isWeekendDate(dateStr)) {
    return hour >= 16 || hour < 10; // Morning/Evening weekend peak or all evening
  }
  return hour >= peakStartHour && hour < peakEndHour;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysDateStr(baseDateStr: string, days: number): string {
  const [y, m, d] = baseDateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
    dt.getDate()
  ).padStart(2, "0")}`;
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TZ-${code}`;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getHoursUntilSlot(dateStr: string, startHour: number): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const slotDate = new Date(y, m - 1, d, startHour, 0, 0, 0);
  return (slotDate.getTime() - Date.now()) / (1000 * 60 * 60);
}
