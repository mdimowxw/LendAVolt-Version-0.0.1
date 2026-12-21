import { VALIDATION_LIMITS } from './validation';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw input cap

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Could not read this image format. Please choose a JPG, PNG, or WebP photo.',
        ),
      );
    };
    img.src = objectUrl;
  });
}

/**
 * Center-crops and compresses a user-selected image file into a compact
 * square data URL (typically 5–15 KB) suitable for saving as a profile avatar.
 */
export async function processProfilePhotoFile(file: File): Promise<string> {
  const mime = (file.type || '').toLowerCase();
  if (mime && !ALLOWED_IMAGE_TYPES.has(mime) && !mime.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That image is too large (max 15 MB). Please pick a smaller photo.');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('Invalid image dimensions. Please choose another photo.');
  }

  // Center-crop square region
  const side = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - side) / 2);
  const sy = Math.floor((srcH - side) / 2);

  const sizeAttempts = [160, 128, 96];
  const qualityAttempts = [0.8, 0.65, 0.5, 0.38];

  for (const size of sizeAttempts) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this photo.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    for (const quality of qualityAttempts) {
      const jpegUrl = canvas.toDataURL('image/jpeg', quality);
      if (jpegUrl.length <= VALIDATION_LIMITS.photoUrlMax) {
        return jpegUrl;
      }
      const webpUrl = canvas.toDataURL('image/webp', quality);
      if (
        webpUrl.startsWith('data:image/webp;base64,') &&
        webpUrl.length <= VALIDATION_LIMITS.photoUrlMax
      ) {
        return webpUrl;
      }
    }
  }

  throw new Error('Could not compress this photo small enough. Please try another image.');
}
