export const MAX_PRODUCT_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB strict DB ceiling
export const MAX_RAW_PRODUCT_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB max input file
export const MAX_PRODUCT_IMAGE_DIMENSION = 1600;

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export type ProductImageErrorCode = "INVALID_FORMAT" | "TOO_LARGE" | "COMPRESSION_FAILED";

export class ProductImageValidationError extends Error {
  code: ProductImageErrorCode;

  constructor(code: ProductImageErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ProductImageValidationError";
    this.code = code;
  }
}

export type CompressedProductImage = {
  file: File;
  originalSize: number;
  compressedSize: number;
  wasCompressed: boolean;
};

export function formatImageFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function isSupportedImageFile(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  if (mime && ALLOWED_MIME_TYPES.has(mime)) {
    return true;
  }
  return ALLOWED_EXTENSIONS.test(file.name || "");
}

function loadHtmlImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file).then((bitmap) => ({
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    }));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new ProductImageValidationError("INVALID_FORMAT", "Invalid image file"));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function buildOutputFileName(originalName: string, mimeType: string): string {
  const baseName = (originalName || "product-image").replace(/\.[^.]+$/, "");
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return `${baseName}.${ext}`;
}

export async function compressProductImage(file: File): Promise<CompressedProductImage> {
  if (!isSupportedImageFile(file)) {
    throw new ProductImageValidationError("INVALID_FORMAT");
  }

  if (file.size > MAX_RAW_PRODUCT_IMAGE_BYTES) {
    throw new ProductImageValidationError("TOO_LARGE");
  }

  if (typeof document === "undefined") {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false,
    };
  }

  const decoded = await loadHtmlImage(file).catch(() => {
    throw new ProductImageValidationError("INVALID_FORMAT");
  });

  try {
    const maxSide = Math.max(decoded.width, decoded.height);
    const needsResize = maxSide > MAX_PRODUCT_IMAGE_DIMENSION;
    const needsCompression = file.size > MAX_PRODUCT_IMAGE_BYTES;

    if (!needsResize && !needsCompression) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        wasCompressed: false,
      };
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      if (file.size <= MAX_PRODUCT_IMAGE_BYTES) {
        return {
          file,
          originalSize: file.size,
          compressedSize: file.size,
          wasCompressed: false,
        };
      }
      throw new ProductImageValidationError("COMPRESSION_FAILED");
    }

    const tryEncodeAtDimension = async (
      targetMaxDim: number,
      qualities: number[],
    ): Promise<Blob | null> => {
      const scale = Math.min(1, targetMaxDim / Math.max(decoded.width, decoded.height));
      const targetWidth = Math.max(1, Math.round(decoded.width * scale));
      const targetHeight = Math.max(1, Math.round(decoded.height * scale));
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      decoded.draw(ctx, targetWidth, targetHeight);

      // Prefer WebP; fall back to JPEG if the browser does not support WebP encoding
      const probeWebp = await canvasToBlob(canvas, "image/webp", qualities[0]);
      const preferMime =
        probeWebp && probeWebp.type === "image/webp" ? "image/webp" : "image/jpeg";

      if (preferMime === "image/webp" && probeWebp && probeWebp.size <= MAX_PRODUCT_IMAGE_BYTES) {
        return probeWebp;
      }

      const startIndex = preferMime === "image/webp" ? 1 : 0;
      for (let i = startIndex; i < qualities.length; i++) {
        const blob = await canvasToBlob(canvas, preferMime, qualities[i]);
        if (blob && blob.size <= MAX_PRODUCT_IMAGE_BYTES) {
          return blob;
        }
      }

      if (preferMime === "image/webp") {
        // Fallback to JPEG at lower quality if WebP still exceeded limit
        const jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.5);
        if (jpegBlob && jpegBlob.size <= MAX_PRODUCT_IMAGE_BYTES) {
          return jpegBlob;
        }
      }

      return null;
    };

    let resultBlob = await tryEncodeAtDimension(
      MAX_PRODUCT_IMAGE_DIMENSION,
      [0.84, 0.74, 0.64, 0.54, 0.44, 0.34],
    );

    if (!resultBlob) {
      const fallbackDims = [1280, 960, 720, 512];
      for (const dim of fallbackDims) {
        resultBlob = await tryEncodeAtDimension(dim, [0.7, 0.55, 0.4]);
        if (resultBlob) break;
      }
    }

    if (!resultBlob || resultBlob.size > MAX_PRODUCT_IMAGE_BYTES) {
      throw new ProductImageValidationError("COMPRESSION_FAILED");
    }

    // If original was already under 1MB and smaller than re-encoded blob, keep original
    if (!needsResize && file.size <= MAX_PRODUCT_IMAGE_BYTES && resultBlob.size >= file.size) {
      return {
        file,
        originalSize: file.size,
        compressedSize: file.size,
        wasCompressed: false,
      };
    }

    const mimeType = resultBlob.type || "image/webp";
    const compressedFile = new File(
      [resultBlob],
      buildOutputFileName(file.name, mimeType),
      { type: mimeType, lastModified: Date.now() },
    );

    return {
      file: compressedFile,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      wasCompressed: compressedFile.size < file.size || needsResize,
    };
  } finally {
    decoded.cleanup();
  }
}
