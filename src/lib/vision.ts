import type { KnowledgeEntry } from "./knowledge";
import { LIBRARY } from "./knowledge";

/** MobileNetV2 fine-tuned on PlantVillage, exported to ONNX for the browser. */
export const MODEL_ID =
  "onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX";

export type Prediction = { label: string; score: number };

type Progress = { status?: string; progress?: number; file?: string };

type Loader = (update: (pct: number) => void) => Promise<{
  (image: unknown, options?: { top_k?: number }): Promise<Prediction[]>;
}>;

let loader: Loader | null = null;

function getLoader(): Loader {
  if (loader) return loader;
  loader = async (update) => {
    const mod = await import("@huggingface/transformers");
    mod.env.allowLocalModels = false;
    mod.env.useBrowserCache = true;

    const pipe = await mod.pipeline("image-classification", MODEL_ID, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (p: Progress) => {
        if (p.status === "progress" && typeof p.progress === "number") {
          update(Math.max(0, Math.min(100, Math.round(p.progress))));
        }
      },
    });

    return (image: unknown, options?: { top_k?: number }) =>
      pipe(image as never, options) as Promise<Prediction[]>;
  };
  return loader;
}

/** Downloads (once) and runs the on-device classifier on a capture. */
export async function classifyWithModel(
  image: string,
  onProgress?: (pct: number) => void
): Promise<Prediction[]> {
  const load = getLoader();
  const pipe = await load(onProgress ?? (() => {}));
  const mod = await import("@huggingface/transformers");
  const raw = await mod.RawImage.fromURL(image);
  return pipe(raw, { top_k: 3 });
}

export function prettyLabel(label: string): string {
  return label.replace(/___/g, " · ").replace(/_/g, " ").trim();
}

const MAP: Array<[RegExp, string]> = [
  [/early[_ ]blight/i, "early-blight"],
  [/late[_ ]blight/i, "late-blight"],
  [/gray[_ ]leaf[_ ]spot|cercospora/i, "gray-leaf-spot"],
  [/northern[_ ]leaf[_ ]blight|leaf[_ ]blight/i, "leaf-blight"],
  [/septoria/i, "septoria"],
  [/leaf[_ ]mold/i, "leaf-mold"],
  [/bacterial[_ ]spot/i, "bacterial-spot"],
  [/powdery/i, "powdery"],
  [/downy/i, "downy-mildew"],
  [/common[_ ]rust|rust/i, "rust"],
  [/spider[_ ]mite/i, "spider-mites"],
  [/mosaic|yellow[_ ]leaf[_ ]curl|virus/i, "mosaic-virus"],
  [/healthy/i, "healthy"],
];

export function mapLabel(label: string): string | null {
  for (const [re, id] of MAP) if (re.test(label)) return id;
  return null;
}

export function entryForLabel(label: string, crop: string): KnowledgeEntry | null {
  const id = mapLabel(label);
  if (id) return LIBRARY.find((e) => e.id === id) ?? null;

  const clean = prettyLabel(label);
  return {
    id: `model-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: clean,
    latin: "Detected by the on-device classifier",
    type: /bacterial/i.test(clean)
      ? "Bacterial"
      : /virus|mosaic|curl/i.test(clean)
        ? "Viral"
        : /mite|worm|beetle|bug|fly/i.test(clean)
          ? "Pest"
          : "Fungal",
    crops: [crop === "Auto" ? "Crop" : crop],
    severity: "Moderate",
    symptoms:
      "The PlantVillage classifier matched this class. Confirm with a clear close-up and local extension advice.",
    spread: "Follow the same sanitation and scouting rules for this crop.",
    prevention: [
      "Isolate and photograph the affected plant.",
      "Scout neighbouring plants for the same signs.",
      "Keep foliage dry and improve airflow.",
      "Confirm the diagnosis with a local extension officer.",
    ],
    treatment:
      "Use a product registered for this crop and confirm the active ingredient with an extension officer.",
  };
}
