export type ScanRecord = {
  id: string;
  at: number;
  crop: string;
  engine: string;
  name: string;
  entryId: string;
  type: string;
  confidence: number;
  modelLabel?: string;
  thumb: string;
  brown: number;
  yellow: number;
  lesions: number;
  quality: number;
};

const KEY = "al-scans";
const LIMIT = 18;

export function loadScans(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScanRecord[]).slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

export function saveScans(records: ScanRecord[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(records.slice(0, LIMIT)));
    return true;
  } catch {
    return false;
  }
}

/** Small persistent thumbnail so history survives without storing full photos. */
export function makeThumb(src: string, width = 260): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
      const w = Math.min(width, img.naturalWidth || width);
      const h = Math.max(1, Math.round(w * ratio));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => reject(new Error("Could not read the image"));
    img.src = src;
  });
}

export function fmtScanTime(at: number): string {
  return new Date(at).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
