/**
 * QR reading for the Cow connection channel.
 *
 * Uses the platform `BarcodeDetector`, which on Android is backed by
 * Play Services — no bundled decoder, so the APK stays small. Everything here
 * degrades to "no scanner on this device" instead of throwing: the manual
 * address field is always available, so a phone without Play Services can
 * still connect.
 */

type BoundingBox = { x: number; y: number; width: number; height: number };

interface DetectedBarcode {
  rawValue: string;
  boundingBox: BoundingBox;
  format?: string;
}

interface BarcodeDetectorLike {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorLike;

declare global {
  var BarcodeDetector: BarcodeDetectorCtor | undefined;
}

function getDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === "undefined") return null;
  const candidate = window.BarcodeDetector;
  return typeof candidate === "function" ? candidate : null;
}

/** Whether a live camera scan is possible on this device at all. */
export function isQrScanSupported(): boolean {
  return (
    getDetectorCtor() !== null &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

/**
 * Scan a single frame out of a video element. Returns the first QR payload, or
 * null when the frame holds nothing readable yet (the caller keeps polling).
 */
export async function readQrFromVideo(
  video: HTMLVideoElement,
): Promise<string | null> {
  const Detector = getDetectorCtor();
  if (!Detector || video.readyState < 2) return null;

  const detector = new Detector({ formats: ["qr_code"] });
  const results = await detector.detect(video);
  for (const match of results) {
    const value = match.rawValue?.trim();
    if (value) return value;
  }
  return null;
}

/**
 * Read a QR code from a still image, used when the camera is unavailable or
 * the user prefers to screenshot the code the Cow host shows.
 *
 * The image is decoded through an <img> element rather than createImageBitmap
 * because the WebView's Bitmap rendering behind BarcodeDetector differs
 * between sources; a laid-out element is the one form it always accepts.
 */
export async function readQrFromImageFile(file: File): Promise<string | null> {
  const Detector = getDetectorCtor();
  if (!Detector) return null;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const detector = new Detector({ formats: ["qr_code"] });
    const results = await detector.detect(image);
    for (const match of results) {
      const value = match.rawValue?.trim();
      if (value) return value;
    }
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image-decode-failed"));
    image.src = src;
  });
}

/**
 * Ask the browser for the back camera and stream it into `video`.
 *
 * The facing constraint is best-effort: many phones expose only a default
 * camera to the WebView, so `environment` is requested without `exact` and the
 * scan simply works whichever camera arrives.
 */
export async function startQrCamera(
  video: HTMLVideoElement,
): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("camera-unsupported");
  }
  const videoElement = video;
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment",
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  });
  videoElement.srcObject = stream;
  await videoElement.play();
  return stream;
}

export function stopQrCamera(
  video: HTMLVideoElement | null,
  stream: MediaStream | null,
): void {
  stream?.getTracks().forEach((track) => track.stop());
  const videoElement = video;
  if (videoElement) videoElement.srcObject = null;
}
