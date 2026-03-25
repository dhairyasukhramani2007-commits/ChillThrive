import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Consistently formats phone numbers to +91XXXXXXXXXX format.
 * Primarily handles Indian numbers but maintains the + prefix for all.
 */
export function formatPhoneNumber(phone: string | number | undefined | null) {
  if (!phone) return "N/A";
  const str = phone.toString().trim();
  // Remove all non-digits
  const digits = str.replace(/\D/g, '');

  // If it starts with 91 and is 12 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  // If it's 10 digits, assume India
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  // Handle other cases
  if (digits.length > 0) {
    return `+${digits}`;
  }

  return str;
}
