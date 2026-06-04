export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif)$/i;

export const DEFAULT_MAX_IMAGE_MB = 5;

export function validateImageFile(
  file: File,
  maxSizeMb = DEFAULT_MAX_IMAGE_MB,
): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return "Invalid format. Use JPEG, PNG, WebP, GIF, or AVIF.";
  }
  if (file.size > maxSizeMb * 1024 * 1024) {
    return `File too large (max ${maxSizeMb}MB).`;
  }
  return null;
}

export function isPersistableImageUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  return !url.startsWith("blob:") && !url.startsWith("data:");
}
