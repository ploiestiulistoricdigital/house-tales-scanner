import { z } from "zod";
import { LOCATION_ERROR, normalizeLocation } from "../../location";

const UNSAFE_URL_SCHEME = /^(javascript|data|vbscript):/i;

export const safeImageUrl = z
  .string()
  .url()
  .max(2000)
  .refine((url) => !UNSAFE_URL_SCHEME.test(url), "URL scheme not allowed");

export const locationInput = z
  .string()
  .max(60)
  .refine((value) => normalizeLocation(value) !== undefined, LOCATION_ERROR)
  .optional()
  .describe("Punctul exact pe hartă: 'latitudine, longitudine', ex: '44.9416, 26.0225'.");
