export type IconName =
  | "leaf"
  | "drop"
  | "pulse"
  | "shield"
  | "chip"
  | "scan"
  | "mail"
  | "lock"
  | "user"
  | "eye"
  | "eyeOff"
  | "building"
  | "check"
  | "arrowLeft"
  | "arrowRight"
  | "sun"
  | "chart"
  | "globe"
  | "camera"
  | "thermometer"
  | "wifi"
  | "battery"
  | "cpu"
  | "qr"
  | "plus"
  | "trash"
  | "refresh"
  | "radio"
  | "search"
  | "image";

const PATHS: Record<IconName, string> = {
  leaf: "M20 4C12 4 5 9 5 17c0 2 1 4 2 4 0-6 4-10 10-12-5 3-8 7-8 12 8 2 15-4 15-13V4h-4Z",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  pulse: "M2 12h5l2-5 3 10 2-5h8",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3Z",
  chip: "M8 8h8v8H8zM4 10h2M4 14h2M18 10h2M18 14h2M10 4v2M14 4v2M10 18v2M14 18v2",
  scan: "M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M7 12h10",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  lock: "M6 10h12v10H6zM9 10V7a3 3 0 0 1 6 0v3M12 14v2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.6-6 8-6s8 2 8 6",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  eyeOff: "M3 3l18 18M10.6 10.7a3 3 0 0 0 4.2 4.2M9.9 5.2A10.8 10.8 0 0 1 12 6c6 0 10 6 10 6a18 18 0 0 1-3 3.6M6.2 6.3A18.6 18.6 0 0 0 2 12s4 6 10 6a10 10 0 0 0 4-.8",
  building: "M4 21V9l8-5 8 5v12M9 21v-6h6v6M3 21h18",
  check: "M4 12.5l5.2 5.2L20 7",
  arrowLeft: "M19 12H5M11 6l-6 6 6 6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  sun: "M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z",
  camera: "M4 8h3l2-2h6l2 2h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  thermometer: "M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0Z",
  wifi: "M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01",
  battery: "M3 8h15v8H3zM18 11h2v2h-2M6 11v2M9 11v2",
  cpu: "M7 7h10v10H7zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z",
  plus: "M12 5v14M5 12h14",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  refresh: "M20 11a8 8 0 1 0-2.3 6.7M20 5v6h-6",
  radio: "M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14",
  search: "M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM16 16l5 5",
  image: "M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6M8.5 9.5h.01",
};

export function Icon({
  name,
  className = "icon",
  strokeWidth = 1.5,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
