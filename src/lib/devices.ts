import type { IconName } from "../components/icons";

export type DeviceKind =
  | "solar-node"
  | "soil-probe"
  | "field-camera"
  | "motion-sensor"
  | "weather-station";

export type Device = {
  id: string;
  name: string;
  kind: DeviceKind;
  model: string;
  block: string;
  status: "online" | "offline";
  battery: number;
  signal: number;
  firmware: string;
  sensors: string[];
  interval: number;
  lastSeen: number;
  pairedAt: number;
};

export type DeviceSpec = {
  kind: DeviceKind;
  name: string;
  model: string;
  tagline: string;
  icon: IconName;
  defaultName: string;
  sensors: string[];
};

export const DEVICE_CATALOG: DeviceSpec[] = [
  {
    kind: "solar-node",
    name: "Solar edge node",
    model: "AL-NODE 04",
    tagline: "The hub. LoRa mesh, camera and soil bus on one pole.",
    icon: "sun",
    defaultName: "Node 05",
    sensors: ["Soil moisture", "Soil pH", "NIR molecule probe", "Canopy camera", "Air temp & RH", "Solar & battery"],
  },
  {
    kind: "soil-probe",
    name: "Soil probe",
    model: "AL-SOIL 02",
    tagline: "Root-zone chemistry at 10, 30 and 60 cm.",
    icon: "drop",
    defaultName: "Probe 03",
    sensors: ["Soil moisture", "Soil pH", "EC / salinity", "N · P · K probe"],
  },
  {
    kind: "field-camera",
    name: "Field camera",
    model: "AL-CAM 01",
    tagline: "12 MP canopy vision with on-device inference.",
    icon: "camera",
    defaultName: "Camera 02",
    sensors: ["Canopy camera", "Leaf wetness", "Air temp & RH"],
  },
  {
    kind: "motion-sensor",
    name: "Motion sensor",
    model: "AL-MOT 03",
    tagline: "PIR and 3-axis IMU for pests, animals and wind.",
    icon: "pulse",
    defaultName: "Motion 04",
    sensors: ["PIR motion", "3-axis IMU", "Air temp & RH"],
  },
  {
    kind: "weather-station",
    name: "Weather station",
    model: "AL-WX 01",
    tagline: "Rain, wind and humidity for spray windows.",
    icon: "radio",
    defaultName: "Weather 01",
    sensors: ["Rain gauge", "Wind speed & direction", "Air temp & RH", "Solar & battery"],
  },
];

export const BLOCKS = [
  "Block A · Maize",
  "Block B · Tomato",
  "Block C · Beans",
  "Block D · Kale",
];

export const INTERVALS = [10, 30, 60, 300];

const STORAGE_KEY = "al-devices";

const now = Date.now();

export const DEFAULT_DEVICES: Device[] = [
  {
    id: "dev-node-04",
    name: "Node 04",
    kind: "solar-node",
    model: "AL-NODE 04",
    block: "Block A · Maize",
    status: "online",
    battery: 92,
    signal: -104,
    firmware: "1.4.2",
    sensors: ["Soil moisture", "Soil pH", "NIR molecule probe", "Canopy camera", "Air temp & RH", "Solar & battery"],
    interval: 30,
    lastSeen: now - 4_000,
    pairedAt: now - 1000 * 60 * 60 * 24 * 46,
  },
  {
    id: "dev-cam-01",
    name: "Camera 01",
    kind: "field-camera",
    model: "AL-CAM 01",
    block: "Block B · Tomato",
    status: "online",
    battery: 64,
    signal: -88,
    firmware: "1.3.8",
    sensors: ["Canopy camera", "Leaf wetness", "Air temp & RH"],
    interval: 30,
    lastSeen: now - 1000 * 60 * 2,
    pairedAt: now - 1000 * 60 * 60 * 24 * 31,
  },
  {
    id: "dev-soil-02",
    name: "Probe 02",
    kind: "soil-probe",
    model: "AL-SOIL 02",
    block: "Block C · Beans",
    status: "online",
    battery: 78,
    signal: -96,
    firmware: "1.2.5",
    sensors: ["Soil moisture", "Soil pH", "EC / salinity", "N · P · K probe"],
    interval: 60,
    lastSeen: now - 1000 * 60 * 6,
    pairedAt: now - 1000 * 60 * 60 * 24 * 18,
  },
  {
    id: "dev-mot-03",
    name: "Motion 03",
    kind: "motion-sensor",
    model: "AL-MOT 03",
    block: "Block D · Kale",
    status: "offline",
    battery: 41,
    signal: -112,
    firmware: "1.1.9",
    sensors: ["PIR motion", "3-axis IMU", "Air temp & RH"],
    interval: 10,
    lastSeen: now - 1000 * 60 * 60 * 7,
    pairedAt: now - 1000 * 60 * 60 * 24 * 9,
  },
];

export function loadDevices(): Device[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEVICES;
    const parsed = JSON.parse(raw) as Device[];
    return Array.isArray(parsed) ? parsed : DEFAULT_DEVICES;
  } catch {
    return DEFAULT_DEVICES;
  }
}

export function saveDevices(devices: Device[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(devices));
  } catch {
    /* storage can be unavailable in private mode — the fleet still works in-session */
  }
}

export function specFor(kind: DeviceKind): DeviceSpec {
  return DEVICE_CATALOG.find((d) => d.kind === kind) ?? DEVICE_CATALOG[0];
}

export function makePairingCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}
