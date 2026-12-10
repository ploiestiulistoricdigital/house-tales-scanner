import { PUBLIC_SITE_URL } from "./site-url";

// Size, margin and format of each QR image the admin asks for.
const QR_PRESETS = {
  /** For printing and downloading. */
  print: "size=600x600&margin=20&format=png",
  /** The preview beside the form. */
  preview: "size=300x300&margin=10",
  /** The small codes in the exported list. */
  list: "size=300x300&margin=8&format=png",
} as const;

export type QrPreset = keyof typeof QR_PRESETS;

/** The public page of a Building, which is also what its QR code encodes. */
export function buildingUrl(slug: string): string {
  return `${PUBLIC_SITE_URL}/b/${slug}`;
}

/** The URL of the QR code image for a Building's page. */
export function qrImageUrl(slug: string, preset: QrPreset): string {
  return `https://api.qrserver.com/v1/create-qr-code/?${QR_PRESETS[preset]}&data=${encodeURIComponent(buildingUrl(slug))}`;
}
