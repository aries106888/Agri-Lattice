import { SIGNATURES } from "./knowledge";
import type { KnowledgeEntry } from "./knowledge";

export type ImageFeatures = {
  width: number;
  height: number;
  green: number;
  yellow: number;
  brown: number;
  white: number;
  dark: number;
  plantCover: number;
  lesions: number;
  brightness: number;
  contrast: number;
  sharpness: number;
  quality: number;
  hint: string;
  hints: string[];
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function hueOf(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/**
 * Measures the actual pixels of a capture: colour classes, lesion clusters,
 * exposure, contrast and focus. Runs fully in the browser, no upload.
 */
export function profileImage(src: string): Promise<ImageFeatures> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || 640;
        const naturalH = img.naturalHeight || 480;
        const w = Math.min(160, naturalW);
        const h = Math.max(1, Math.round((naturalH / naturalW) * w));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const total = w * h;

        const luma = new Float32Array(total);
        const gridW = 16;
        const gridH = Math.max(4, Math.round((h / w) * gridW));
        const brownCells = new Float32Array(gridW * gridH);
        const cellCounts = new Float32Array(gridW * gridH);

        let green = 0;
        let yellow = 0;
        let brown = 0;
        let white = 0;
        let dark = 0;
        let lumaSum = 0;
        let lumaSq = 0;

        for (let i = 0; i < total; i++) {
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const v = max / 255;
          const s = max === 0 ? 0 : (max - min) / max;
          const hue = hueOf(r, g, b);
          const y = 0.299 * r + 0.587 * g + 0.114 * b;
          luma[i] = y;
          lumaSum += y;
          lumaSq += y * y;

          let isBrown = false;
          if (v < 0.14) {
            dark++;
          } else if (s < 0.16 && v > 0.62) {
            white++;
          } else if (hue >= 62 && hue <= 175 && s > 0.16) {
            green++;
          } else if (hue >= 38 && hue < 62 && s > 0.22 && v > 0.25) {
            yellow++;
          } else if ((hue >= 4 && hue < 38 && s > 0.22 && v > 0.12) || hue < 4 || hue >= 345) {
            brown++;
            isBrown = true;
          }

          if (isBrown) {
            const x = i % w;
            const yy = (i / w) | 0;
            const cx = Math.min(gridW - 1, Math.floor((x / w) * gridW));
            const cy = Math.min(gridH - 1, Math.floor((yy / h) * gridH));
            brownCells[cy * gridW + cx] += 1;
          }
          const x = i % w;
          const yy = (i / w) | 0;
          const cx = Math.min(gridW - 1, Math.floor((x / w) * gridW));
          const cy = Math.min(gridH - 1, Math.floor((yy / h) * gridH));
          cellCounts[cy * gridW + cx] += 1;
        }

        // Connected brown clusters ≈ lesion count
        const affected = new Uint8Array(gridW * gridH);
        for (let i = 0; i < affected.length; i++) {
          const ratio = cellCounts[i] ? brownCells[i] / cellCounts[i] : 0;
          affected[i] = ratio > 0.18 ? 1 : 0;
        }
        const visited = new Uint8Array(affected.length);
        let lesions = 0;
        for (let i = 0; i < affected.length; i++) {
          if (!affected[i] || visited[i]) continue;
          lesions++;
          const stack = [i];
          visited[i] = 1;
          while (stack.length) {
            const cur = stack.pop() as number;
            const cx = cur % gridW;
            const cy = (cur / gridW) | 0;
            const neighbours = [
              cx > 0 ? cur - 1 : -1,
              cx < gridW - 1 ? cur + 1 : -1,
              cy > 0 ? cur - gridW : -1,
              cy < gridH - 1 ? cur + gridW : -1,
            ];
            for (const n of neighbours) {
              if (n >= 0 && affected[n] && !visited[n]) {
                visited[n] = 1;
                stack.push(n);
              }
            }
          }
        }

        // Focus: variance of the Laplacian on the luma channel
        let lapSum = 0;
        let lapCount = 0;
        for (let yy = 1; yy < h - 1; yy++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = yy * w + x;
            const lap =
              4 * luma[idx] - luma[idx - 1] - luma[idx + 1] - luma[idx - w] - luma[idx + w];
            lapSum += lap * lap;
            lapCount++;
          }
        }
        const lapVar = lapCount ? lapSum / lapCount : 0;

        const pct = (n: number) => (n / total) * 100;
        const brightness = lumaSum / total;
        const variance = Math.max(0, lumaSq / total - brightness * brightness);
        const contrast = Math.sqrt(variance);
        const sharpness = clamp(Math.sqrt(lapVar) * 2.4, 0, 100);
        const plantCover = clamp(green + yellow + brown + white, 0, 100);

        const brightScore = clamp(100 - Math.abs(brightness - 125) * 1.4, 0, 100);
        const contrastScore = clamp((contrast - 12) * 3, 0, 100);
        const resScore = clamp(naturalW / 10, 0, 100);
        const quality = clamp(
          brightScore * 0.3 + contrastScore * 0.22 + sharpness * 0.34 + resScore * 0.14,
          0,
          100
        );

        const hints: string[] = [];
        if (brightness < 60) hints.push("Too dark — move into better light.");
        if (brightness > 200) hints.push("Overexposed — avoid direct glare on the leaf.");
        if (contrast < 20) hints.push("Low contrast — fill the frame with the leaf.");
        if (sharpness < 28) hints.push("Soft focus — hold steady and tap to focus.");
        if (pct(green + yellow + brown) < 12) hints.push("Move closer so the leaf fills the frame.");

        resolve({
          width: naturalW,
          height: naturalH,
          green: pct(green),
          yellow: pct(yellow),
          brown: pct(brown),
          white: pct(white),
          dark: pct(dark),
          plantCover,
          lesions: Math.min(lesions, 30),
          brightness,
          contrast,
          sharpness,
          quality,
          hint: hints[0] ?? "Sharp, well-lit capture — ready to scan.",
          hints,
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Could not read the image"));
      }
    };
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

/** Distance between the measured pixels and a disease's expected signature. */
export function scoreEntry(entry: KnowledgeEntry, f: ImageFeatures): number {
  const profile = SIGNATURES[entry.id];
  if (!profile) return 50;

  // Compare against leaf pixels, not the whole frame: soil and shadows skew
  // absolute percentages and used to make pests look like spot diseases.
  const plant = Math.max(1, f.green + f.yellow + f.brown + f.white);
  const brown = (f.brown / plant) * 100;
  const yellow = (f.yellow / plant) * 100;
  const white = (f.white / plant) * 100;

  const distance =
    Math.abs(brown - profile.brown) * 1.1 +
    Math.abs(yellow - profile.yellow) * 0.8 +
    Math.abs(white - profile.white) * 1.0 +
    Math.abs(Math.min(f.lesions, 16) - profile.lesions) * 2.4;

  let score = 95 - distance * 0.55;
  if (f.quality < 45) score -= 6;
  if (f.plantCover < 15) score -= 4;
  return Math.round(clamp(score, 28, 85));
}
