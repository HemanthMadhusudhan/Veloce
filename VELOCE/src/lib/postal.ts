import type { RegionCode } from "./region";

export type PostalRule = {
  label: string;
  placeholder: string;
  maxLength: number;
  numericOnly: boolean;
  optional?: boolean;
  errorMessage: string;
  regex: RegExp;
  zippoCountry?: string;
};

export const POSTAL_RULES: Record<RegionCode, PostalRule> = {
  IN: {
    label: "PIN Code",
    placeholder: "e.g. 560001",
    maxLength: 6,
    numericOnly: true,
    errorMessage: "Enter a valid 6-digit Indian PIN code",
    regex: /^[1-9][0-9]{5}$/,
  },
  US: {
    label: "ZIP Code",
    placeholder: "e.g. 10001",
    maxLength: 10,
    numericOnly: false,
    errorMessage: "Enter a valid 5-digit US ZIP code (e.g. 10001)",
    regex: /^\d{5}(-\d{4})?$/,
    zippoCountry: "us",
  },
  GB: {
    label: "Postcode",
    placeholder: "e.g. SW1A 1AA",
    maxLength: 8,
    numericOnly: false,
    errorMessage: "Enter a valid UK postcode (e.g. SW1A 1AA)",
    regex: /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i,
    zippoCountry: "gb",
  },
  CA: {
    label: "Postal Code",
    placeholder: "e.g. M5V 3L9",
    maxLength: 7,
    numericOnly: false,
    errorMessage: "Enter a valid Canadian postal code (e.g. M5V 3L9)",
    regex: /^[A-Z]\d[A-Z]\s*\d[A-Z]\d$/i,
    zippoCountry: "ca",
  },
  AU: {
    label: "Postcode",
    placeholder: "e.g. 2000",
    maxLength: 4,
    numericOnly: true,
    errorMessage: "Enter a valid 4-digit Australian postcode",
    regex: /^\d{4}$/,
    zippoCountry: "au",
  },
  EU: {
    label: "Postal Code",
    placeholder: "e.g. 75001 or 10115",
    maxLength: 10,
    numericOnly: false,
    errorMessage: "Enter a valid postal code (4–10 characters)",
    regex: /^[A-Z0-9\s-]{4,10}$/i,
  },
  AE: {
    label: "P.O. Box / Postal (Optional)",
    placeholder: "e.g. 00000",
    maxLength: 12,
    numericOnly: false,
    optional: true,
    errorMessage: "Enter a valid P.O. Box or leave blank",
    regex: /^[A-Z0-9\s-]{0,12}$/i,
  },
  WORLD: {
    label: "Postal / ZIP Code",
    placeholder: "Enter postal code",
    maxLength: 12,
    numericOnly: false,
    errorMessage: "Enter a valid postal / ZIP code (3–12 characters)",
    regex: /^[A-Z0-9\s-]{3,12}$/i,
  },
};

export function validatePostalCode(code: string, regionCode: RegionCode): string | null {
  const rule = POSTAL_RULES[regionCode] || POSTAL_RULES.WORLD;
  const clean = code.trim();
  if (!clean) {
    return rule.optional ? null : rule.errorMessage;
  }
  if (!rule.regex.test(clean)) {
    return rule.errorMessage;
  }
  return null;
}

export type PostalLookupResult = {
  valid: boolean;
  city?: string;
  state?: string;
};

/**
 * Verifies postal/ZIP code and resolves city & state/province for India and supported international regions.
 */
export async function lookupPostalCode(
  code: string,
  regionCode: RegionCode,
): Promise<PostalLookupResult | null> {
  const rule = POSTAL_RULES[regionCode] || POSTAL_RULES.WORLD;
  const clean = code.trim();
  if (!clean || !rule.regex.test(clean)) return null;

  if (regionCode === "IN") {
    const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
    const data = await res.json();
    if (Array.isArray(data) && data[0]?.Status === "Success" && data[0]?.PostOffice?.length > 0) {
      const po = data[0].PostOffice[0];
      return {
        valid: true,
        city: po.District || po.Block || po.Circle || "",
        state: po.State || "",
      };
    }
    return { valid: false };
  }

  if (rule.zippoCountry) {
    const queryCode =
      regionCode === "CA"
        ? clean.replace(/\s+/g, "").slice(0, 3).toUpperCase()
        : regionCode === "US"
          ? clean.slice(0, 5)
          : clean.toUpperCase();
    const res = await fetch(`https://api.zippopotam.us/${rule.zippoCountry}/${encodeURIComponent(queryCode)}`);
    if (!res.ok) return { valid: false };
    const data = await res.json();
    const place = data?.places?.[0];
    if (place) {
      return {
        valid: true,
        city: place["place name"] || "",
        state: place["state"] || place["state abbreviation"] || "",
      };
    }
    return { valid: false };
  }

  // Format-validated regions without a free lookup API (EU, AE, WORLD)
  return { valid: true };
}
