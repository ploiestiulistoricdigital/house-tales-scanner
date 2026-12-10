import { z } from "zod";

/**
 * The URL of an image or photo. Only http and https are accepted, so a stored
 * URL can never be a `javascript:` or `data:` link (several are rendered as
 * `<a href>` on public pages).
 */
export const imageUrl = z.url({ protocol: /^https?$/ }).max(2000);

/** Same, for fields where an empty string means "none". */
export const imageUrlOrEmpty = imageUrl.or(z.literal(""));
