export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
export const TARGET_IMAGE_MAX_DIM = 1280;
export const TARGET_IMAGE_QUALITY = 0.78;
export const MAX_SOURCE_DIMENSION_PX = 8_192;
export const MAX_TOTAL_PIXELS = 25_000_000;

export interface ImageUploadInput {
  mimeType: string;
  byteSize: number;
  width: number;
  height: number;
  maxDim?: number;
  quality?: number;
  lang?: 'en' | 'ar';
}

export type ImageUploadPlanResult =
  | {
      ok: true;
      mimeType: AllowedImageMimeType;
      originalBytes: number;
      targetWidth: number;
      targetHeight: number;
      shouldResize: boolean;
      quality: number;
      stripMetadata: true;
    }
  | {
      ok: false;
      code:
        | 'unsupported_mime_type'
        | 'invalid_file_size'
        | 'file_too_large'
        | 'invalid_dimensions';
      error: string;
    };

function isAllowedMimeType(mime: string): mime is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
}

export function validateAndPlanImageUpload(input: ImageUploadInput): ImageUploadPlanResult {
  const normalizedMime =
    typeof input.mimeType === 'string' ? input.mimeType.trim().toLowerCase() : '';

  if (!isAllowedMimeType(normalizedMime)) {
    return {
      ok: false,
      code: 'unsupported_mime_type',
      error:
        input.lang === 'ar'
          ? 'يُسمح فقط برفع صور بصيغة JPEG أو PNG أو WebP. اختر صورة مدعومة وحاول مرة أخرى.'
          : 'Only JPEG, PNG, and WebP images are supported for uploads.',
    };
  }

  if (
    typeof input.byteSize !== 'number' ||
    !Number.isFinite(input.byteSize) ||
    input.byteSize <= 0
  ) {
    return {
      ok: false,
      code: 'invalid_file_size',
      error:
        input.lang === 'ar'
          ? 'حجم ملف الصورة غير صالح ويجب أن يكون أكبر من صفر بايت. اختر ملفاً آخر وحاول مرة أخرى.'
          : 'Image file size must be greater than zero bytes.',
    };
  }

  if (input.byteSize > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      code: 'file_too_large',
      error:
        input.lang === 'ar'
          ? 'تتجاوز الصورة الحد الأقصى المسموح به (5 ميجابايت). اختر صورة أصغر حجماً وحاول مرة أخرى.'
          : 'Image exceeds the maximum allowed size of 5 MB.',
    };
  }

  if (
    typeof input.width !== 'number' ||
    typeof input.height !== 'number' ||
    !Number.isInteger(input.width) ||
    !Number.isInteger(input.height) ||
    input.width <= 0 ||
    input.height <= 0 ||
    input.width > MAX_SOURCE_DIMENSION_PX ||
    input.height > MAX_SOURCE_DIMENSION_PX ||
    input.width * input.height > MAX_TOTAL_PIXELS
  ) {
    return {
      ok: false,
      code: 'invalid_dimensions',
      error:
        input.lang === 'ar'
          ? 'أبعاد الصورة غير صالحة أو تتجاوز الحد الآمن (8192 بكسل للضلع و25 ميجابكسل إجمالاً). اختر صورة أصغر وحاول مرة أخرى.'
          : 'Image dimensions must be positive integers up to 8,192 px per side and 25 megapixels total. Choose a smaller photo and try again.',
    };
  }

  const maxDim =
    typeof input.maxDim === 'number' && Number.isFinite(input.maxDim) && input.maxDim >= 64
      ? Math.min(TARGET_IMAGE_MAX_DIM, Math.floor(input.maxDim))
      : TARGET_IMAGE_MAX_DIM;

  const quality =
    typeof input.quality === 'number' && Number.isFinite(input.quality)
      ? Math.min(0.95, Math.max(0.5, input.quality))
      : TARGET_IMAGE_QUALITY;

  const longestSide = Math.max(input.width, input.height);
  const shouldResize = longestSide > maxDim;
  const scale = shouldResize ? maxDim / longestSide : 1;

  return {
    ok: true,
    mimeType: normalizedMime,
    originalBytes: Math.floor(input.byteSize),
    targetWidth: Math.max(1, Math.round(input.width * scale)),
    targetHeight: Math.max(1, Math.round(input.height * scale)),
    shouldResize,
    quality,
    stripMetadata: true,
  };
}
