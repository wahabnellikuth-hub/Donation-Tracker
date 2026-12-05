export interface OptimizedImageResult {
  blob: Blob;
  dataUrl: string;
  originalBytes: number;
  optimizedBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

/**
 * Mobile-friendly client-side image optimization:
 * Resizes large camera/gallery photos to max 1600px wide and compresses cleanly
 * so uploads over mobile data are fast and storage stays lean.
 */
export async function optimizeBannerImage(
  file: File,
  maxWidth = 1600,
  quality = 0.84
): Promise<OptimizedImageResult> {
  const originalBytes = file.size;

  const imageBitmap = await loadImageElement(file);
  const scale = imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * scale));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image optimization canvas');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const mimeType = supportsWebP(canvas) ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image compression failed'))),
      mimeType,
      quality
    );
  });

  const dataUrl = await blobToDataUrl(blob);

  return {
    blob,
    dataUrl,
    originalBytes,
    optimizedBytes: blob.size,
    width: targetWidth,
    height: targetHeight,
    mimeType,
  };
}

function supportsWebP(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read selected file'));
    reader.readAsDataURL(file);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not convert optimized image'));
    reader.readAsDataURL(blob);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
