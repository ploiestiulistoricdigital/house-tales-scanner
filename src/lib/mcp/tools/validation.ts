import { z } from "zod";
import { LOCATION_ERROR, normalizeLocation } from "../../location";

export const locationInput = z
  .string()
  .max(60)
  .refine((value) => normalizeLocation(value) !== undefined, LOCATION_ERROR)
  .optional()
  .describe("Punctul exact pe hartă: 'latitudine, longitudine', ex: '44.9416, 26.0225'.");
