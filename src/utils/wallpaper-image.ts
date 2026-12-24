const MAX_EDGE = 2560;
/** localStorage holds ~5 MB; base64 inflates by a third, so stay well below. */
const MAX_DATA_URL_LENGTH = 2_400_000;

async function decodeImage(
  file: File,
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return bitmap;
    } catch {
      // HEIC and other formats some browsers cannot bitmap-decode fall through.
    }
  }

  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image-decode-failed"));
    };
    image.src = url;
  });
}

/**
 * Turns a picked photo into a data URL small enough to live in localStorage.
 * Photos from phone libraries are often 12 MP, so they are downscaled and
 * re-encoded as JPEG before they ever reach storage.
 */
export async function imageFileToWallpaperDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("not-an-image");
  }

  const source = await decodeImage(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas-unavailable");

  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source && typeof source.close === "function") source.close();

  let quality = 0.86;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  while (dataUrl.length > MAX_DATA_URL_LENGTH && quality > 0.5) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }

  if (dataUrl.length > MAX_DATA_URL_LENGTH) throw new Error("image-too-large");
  return dataUrl;
}

export function isUploadedWallpaper(value: string): boolean {
  return value.startsWith("data:image/");
}
