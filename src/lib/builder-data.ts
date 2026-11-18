export type BuilderGroup = "Core components" | "Peripherals & others";
export type BuilderSocket = "LGA1700" | "AM5";
export type BuilderMemory = "DDR4" | "DDR5";
export type CctvSystem = "analog" | "ip";

export type BuilderSlot = {
  id: string;
  label: string;
  note: string;
  required?: boolean;
  multi?: boolean;
  group: BuilderGroup;
  slugs: string[];
  addLabel?: string;
  qtyLabel?: string;
};

export type BuilderEntry = { slug: string; qty: number };
export type BuilderSelection = Record<string, BuilderEntry[]>;

export type BuilderSpec = {
  socket?: BuilderSocket;
  sockets?: BuilderSocket[];
  memory?: BuilderMemory;
  system?: CctvSystem;
  channels?: number;
  resolution?: string;
};

export const pcBuilderSlots: BuilderSlot[] = [
  {
    id: "cpu",
    label: "CPU",
    note: "Intel or AMD processor",
    required: true,
    group: "Core components",
    slugs: ["intel-core-i5-13400f", "amd-ryzen-5-7600"],
  },
  {
    id: "cooler",
    label: "CPU cooler",
    note: "Socket-matched cooling",
    group: "Core components",
    slugs: ["deepcool-ak400", "nzxt-kraken-240", "intel-laminar-rm1", "amd-wraith-stealth"],
  },
  {
    id: "motherboard",
    label: "Motherboard",
    note: "Matched to your CPU socket",
    required: true,
    group: "Core components",
    slugs: ["msi-b760m-mortar-wifi", "gigabyte-b760m-ds3h-ddr4", "asus-tuf-b650m-plus-wifi"],
  },
  {
    id: "ram",
    label: "RAM",
    note: "Matched to your motherboard's memory",
    required: true,
    multi: true,
    group: "Core components",
    slugs: [
      "corsair-vengeance-16gb-ddr5",
      "corsair-vengeance-32gb-ddr5",
      "kingston-fury-beast-16gb-ddr5",
      "corsair-vengeance-lpx-16gb-ddr4",
      "kingston-fury-beast-8gb-ddr4",
    ],
    addLabel: "Add another RAM",
  },
  {
    id: "storage",
    label: "Storage",
    note: "SSD for boot and games",
    required: true,
    multi: true,
    group: "Core components",
    slugs: ["wd-black-sn770-500gb", "samsung-990-pro-1tb", "samsung-990-pro-2tb"],
    addLabel: "Add another storage drive",
  },
  {
    id: "gpu",
    label: "Graphics card",
    note: "Gaming and creative power",
    group: "Core components",
    slugs: ["asus-dual-rtx-4060-8gb", "msi-rtx-4060-ti-16gb", "asus-rtx-4070-super-12gb"],
  },
  {
    id: "psu",
    label: "Power supply",
    note: "Safe, stable power",
    group: "Core components",
    slugs: ["corsair-cv550-80-bronze", "msi-mag-a750gl-pcie5"],
  },
  {
    id: "case",
    label: "Casing",
    note: "Airflow and style",
    group: "Core components",
    slugs: ["deepcool-cc560-mesh", "corsair-4000d-airflow-rgb"],
  },
  {
    id: "monitor",
    label: "Monitor",
    note: "Complete your setup",
    group: "Peripherals & others",
    slugs: ["lg-24mr400-24-100hz", "aoc-27g4-27-165hz", "lg-27up550-27-4k"],
  },
  {
    id: "case-cooler",
    label: "Case fan",
    note: "Extra case airflow",
    group: "Peripherals & others",
    slugs: ["deepcool-fc120-3in1", "corsair-sp120-rgb-elite"],
  },
  {
    id: "keyboard",
    label: "Keyboard",
    note: "Wired, wireless or mechanical",
    group: "Peripherals & others",
    slugs: ["logitech-k380", "razer-blackwidow-v4"],
  },
  {
    id: "mouse",
    label: "Mouse",
    note: "Work or esports mouse",
    group: "Peripherals & others",
    slugs: ["logitech-g502x", "razer-viper-v3"],
  },
  {
    id: "speaker",
    label: "Speakers & home theatre",
    note: "Desktop audio",
    group: "Peripherals & others",
    slugs: ["logitech-z407-speakers", "creative-pebble-v3"],
  },
  {
    id: "headphone",
    label: "Headphone",
    note: "Calls, music and gaming",
    group: "Peripherals & others",
    slugs: ["hyperx-cloud-stinger-2", "hyperx-cloud-iii"],
  },
  {
    id: "wifi",
    label: "Wi-Fi adapter / LAN card",
    note: "Add wireless or wired networking",
    group: "Peripherals & others",
    slugs: ["tp-link-archer-tx50e", "tp-link-archer-t3u-plus"],
  },
  {
    id: "antivirus",
    label: "Antivirus",
    note: "Protect your new build",
    group: "Peripherals & others",
    slugs: ["quick-heal-total-security-1yr", "bitdefender-total-security-3-devices"],
  },
  {
    id: "ups",
    label: "UPS",
    note: "Backup power and surge protection",
    group: "Peripherals & others",
    slugs: ["apc-back-ups-650va", "walton-1200va-ups"],
  },
  {
    id: "extras",
    label: "Extras",
    note: "Add any other accessories you need",
    multi: true,
    group: "Peripherals & others",
    slugs: ["anker-usb-c-7-in-1-hub", "digitalmart-cable-management-kit"],
    addLabel: "Add another item",
  },
];

export const cctvBuilderSlots: BuilderSlot[] = [
  {
    id: "camera",
    label: "Camera",
    note: "Analog HD or IP cameras",
    required: true,
    multi: true,
    group: "Core components",
    slugs: ["hikvision-2mp-dome-camera", "dahua-5mp-dome-camera", "hikvision-4mp-ip-dome", "dahua-4mp-ip-dome"],
    addLabel: "Add another camera",
    qtyLabel: "cameras",
  },
  {
    id: "recorder",
    label: "Video recorder",
    note: "DVR for analog, NVR for IP",
    required: true,
    group: "Core components",
    slugs: ["hikvision-4ch-dvr", "hikvision-8ch-dvr", "hikvision-4ch-nvr", "hikvision-8ch-nvr"],
  },
  {
    id: "storage",
    label: "Storage",
    note: "24/7 surveillance drive",
    required: true,
    group: "Core components",
    slugs: ["wd-purple-1tb", "wd-purple-2tb"],
  },
  {
    id: "power",
    label: "Power source",
    note: "Adapter for analog, PoE switch for IP",
    group: "Peripherals & others",
    slugs: ["hikvision-12v-2a-adapter", "hikvision-8port-poe-switch"],
  },
  {
    id: "connector",
    label: "Connector",
    note: "BNC for analog, RJ45 for IP",
    group: "Peripherals & others",
    slugs: ["bnc-connectors-10-pack", "rj45-connectors-10-pack"],
  },
  {
    id: "cable",
    label: "Cable",
    note: "Coaxial or Cat6 cable run",
    group: "Peripherals & others",
    slugs: ["coax-cable-100m", "cat6-cable-100m"],
  },
  {
    id: "display",
    label: "Display",
    note: "Optional monitor for the recorder",
    group: "Peripherals & others",
    slugs: ["lg-24mr400-24-100hz", "aoc-27g4-27-165hz"],
  },
  {
    id: "keyboard",
    label: "Keyboard",
    note: "Optional keyboard for DVR/NVR setup",
    group: "Peripherals & others",
    slugs: ["logitech-k380"],
  },
  {
    id: "router",
    label: "Router",
    note: "Optional remote viewing over the internet",
    group: "Peripherals & others",
    slugs: ["tp-link-archer-ax23", "tp-link-archer-ax55"],
  },
  {
    id: "extras",
    label: "Extras",
    note: "Add installation items or anything else",
    multi: true,
    group: "Peripherals & others",
    slugs: ["cctv-installation-kit", "digitalmart-cable-management-kit"],
    addLabel: "Add another item",
  },
];

export const builderSpecs: Record<string, BuilderSpec> = {
  "intel-core-i5-13400f": { socket: "LGA1700" },
  "amd-ryzen-5-7600": { socket: "AM5" },

  "deepcool-ak400": { sockets: ["LGA1700", "AM5"] },
  "nzxt-kraken-240": { sockets: ["LGA1700", "AM5"] },
  "intel-laminar-rm1": { sockets: ["LGA1700"] },
  "amd-wraith-stealth": { sockets: ["AM5"] },

  "msi-b760m-mortar-wifi": { socket: "LGA1700", memory: "DDR5" },
  "gigabyte-b760m-ds3h-ddr4": { socket: "LGA1700", memory: "DDR4" },
  "asus-tuf-b650m-plus-wifi": { socket: "AM5", memory: "DDR5" },

  "corsair-vengeance-16gb-ddr5": { memory: "DDR5" },
  "corsair-vengeance-32gb-ddr5": { memory: "DDR5" },
  "kingston-fury-beast-16gb-ddr5": { memory: "DDR5" },
  "corsair-vengeance-lpx-16gb-ddr4": { memory: "DDR4" },
  "kingston-fury-beast-8gb-ddr4": { memory: "DDR4" },

  "hikvision-2mp-dome-camera": { system: "analog", resolution: "2MP Full HD" },
  "dahua-5mp-dome-camera": { system: "analog", resolution: "5MP" },
  "hikvision-4mp-ip-dome": { system: "ip", resolution: "4MP IP" },
  "dahua-4mp-ip-dome": { system: "ip", resolution: "4MP IP" },

  "hikvision-4ch-dvr": { system: "analog", channels: 4 },
  "hikvision-8ch-dvr": { system: "analog", channels: 8 },
  "hikvision-4ch-nvr": { system: "ip", channels: 4 },
  "hikvision-8ch-nvr": { system: "ip", channels: 8 },

  "hikvision-12v-2a-adapter": { system: "analog" },
  "hikvision-8port-poe-switch": { system: "ip" },
  "bnc-connectors-10-pack": { system: "analog" },
  "rj45-connectors-10-pack": { system: "ip" },
  "coax-cable-100m": { system: "analog" },
  "cat6-cable-100m": { system: "ip" },
};

export const builderWatts: Record<string, number> = {
  "amd-ryzen-5-7600": 65,
  "intel-core-i5-13400f": 65,
  "deepcool-ak400": 5,
  "nzxt-kraken-240": 10,
  "intel-laminar-rm1": 5,
  "amd-wraith-stealth": 5,
  "msi-b760m-mortar-wifi": 35,
  "gigabyte-b760m-ds3h-ddr4": 35,
  "asus-tuf-b650m-plus-wifi": 35,
  "corsair-vengeance-16gb-ddr5": 8,
  "corsair-vengeance-32gb-ddr5": 10,
  "kingston-fury-beast-16gb-ddr5": 8,
  "corsair-vengeance-lpx-16gb-ddr4": 6,
  "kingston-fury-beast-8gb-ddr4": 4,
  "wd-black-sn770-500gb": 6,
  "samsung-990-pro-1tb": 8,
  "samsung-990-pro-2tb": 8,
  "asus-dual-rtx-4060-8gb": 115,
  "msi-rtx-4060-ti-16gb": 165,
  "asus-rtx-4070-super-12gb": 220,
  "corsair-cv550-80-bronze": 0,
  "msi-mag-a750gl-pcie5": 0,
  "deepcool-cc560-mesh": 5,
  "corsair-4000d-airflow-rgb": 8,
  "lg-24mr400-24-100hz": 25,
  "aoc-27g4-27-165hz": 30,
  "lg-27up550-27-4k": 35,
  "deepcool-fc120-3in1": 5,
  "corsair-sp120-rgb-elite": 4,
  "logitech-k380": 1,
  "razer-blackwidow-v4": 3,
  "logitech-g502x": 2,
  "razer-viper-v3": 2,
  "logitech-z407-speakers": 20,
  "creative-pebble-v3": 8,
  "hyperx-cloud-stinger-2": 2,
  "hyperx-cloud-iii": 2,
  "tp-link-archer-tx50e": 5,
  "tp-link-archer-t3u-plus": 3,
  "apc-back-ups-650va": 0,
  "walton-1200va-ups": 0,
  "anker-usb-c-7-in-1-hub": 3,
  "digitalmart-cable-management-kit": 0,
  "hikvision-2mp-dome-camera": 5,
  "dahua-5mp-dome-camera": 6,
  "hikvision-4mp-ip-dome": 7,
  "dahua-4mp-ip-dome": 7,
  "hikvision-4ch-dvr": 12,
  "hikvision-8ch-dvr": 18,
  "hikvision-4ch-nvr": 10,
  "hikvision-8ch-nvr": 15,
  "wd-purple-1tb": 6,
  "wd-purple-2tb": 6,
  "hikvision-12v-2a-adapter": 0,
  "hikvision-8port-poe-switch": 15,
};

const firstSlug = (selection: BuilderSelection, slotId: string) => selection[slotId]?.[0]?.slug;

export const cpuSocketFor = (selection: BuilderSelection): BuilderSocket | undefined => {
  const slug = firstSlug(selection, "cpu");
  return slug ? builderSpecs[slug]?.socket : undefined;
};

export const boardMemoryFor = (selection: BuilderSelection): BuilderMemory | undefined => {
  const slug = firstSlug(selection, "motherboard");
  return slug ? builderSpecs[slug]?.memory : undefined;
};

export function isPcOptionCompatible(slotId: string, slug: string, selection: BuilderSelection) {
  const spec = builderSpecs[slug];
  if (!spec) return true;
  const socket = cpuSocketFor(selection);
  if (slotId === "motherboard") {
    return !socket || spec.socket === socket;
  }
  if (slotId === "cooler") {
    return !socket || !spec.sockets || spec.sockets.includes(socket);
  }
  if (slotId === "ram") {
    const memory = boardMemoryFor(selection);
    return !memory || spec.memory === memory;
  }
  return true;
}

export function isCctvOptionCompatible(slotId: string, slug: string, system: CctvSystem) {
  if (!["camera", "recorder", "power", "connector", "cable"].includes(slotId)) return true;
  const spec = builderSpecs[slug];
  return !spec?.system || spec.system === system;
}

export function prunePcSelection(selection: BuilderSelection): {
  selection: BuilderSelection;
  removed: string[];
} {
  const next: BuilderSelection = { ...selection };
  const removed: string[] = [];
  const socket = cpuSocketFor(next);

  if (socket && next.motherboard?.length) {
    const board = next.motherboard[0];
    const boardSpec = builderSpecs[board.slug];
    if (boardSpec?.socket && boardSpec.socket !== socket) {
      next.motherboard = [];
      next.ram = [];
      removed.push("Motherboard", "RAM");
    }
  }

  const memory = boardMemoryFor(next);
  if (memory && next.ram?.length) {
    const kept = next.ram.filter((entry) => {
      const spec = builderSpecs[entry.slug];
      return !spec?.memory || spec.memory === memory;
    });
    if (kept.length !== next.ram.length) {
      next.ram = kept;
      removed.push("RAM");
    }
  }

  if (socket && next.cooler?.length) {
    const kept = next.cooler.filter((entry) => {
      const sockets = builderSpecs[entry.slug]?.sockets;
      return !sockets || sockets.includes(socket);
    });
    if (kept.length !== next.cooler.length) {
      next.cooler = kept;
      removed.push("CPU cooler");
    }
  }

  return { selection: next, removed: [...new Set(removed)] };
}

export function pruneCctvSelection(
  selection: BuilderSelection,
  system: CctvSystem
): { selection: BuilderSelection; removed: string[]; trimmedCameras: number } {
  const next: BuilderSelection = { ...selection };
  const removed: string[] = [];

  (["camera", "recorder", "power", "connector", "cable"] as const).forEach((slotId) => {
    const entries = next[slotId];
    if (!entries?.length) return;
    const kept = entries.filter((entry) => isCctvOptionCompatible(slotId, entry.slug, system));
    if (kept.length !== entries.length) {
      next[slotId] = kept;
      removed.push(
        slotId === "camera"
          ? "Camera"
          : slotId === "recorder"
            ? "Video recorder"
            : slotId === "power"
              ? "Power source"
              : slotId === "connector"
                ? "Connector"
                : "Cable"
      );
    }
  });

  const recorderSlug = next.recorder?.[0]?.slug;
  const channels = recorderSlug ? builderSpecs[recorderSlug]?.channels : undefined;
  let trimmedCameras = 0;
  if (channels && next.camera?.length) {
    let remaining = channels;
    const kept: BuilderEntry[] = [];
    next.camera.forEach((entry) => {
      if (remaining <= 0) {
        trimmedCameras += entry.qty;
        return;
      }
      const qty = Math.min(entry.qty, remaining);
      if (qty < entry.qty) trimmedCameras += entry.qty - qty;
      kept.push({ ...entry, qty });
      remaining -= qty;
    });
    if (trimmedCameras > 0) {
      next.camera = kept;
      removed.push("Extra cameras");
    }
  }

  return { selection: next, removed: [...new Set(removed)], trimmedCameras };
}

export function cameraCapacity(selection: BuilderSelection): number | undefined {
  const slug = firstSlug(selection, "recorder");
  return slug ? builderSpecs[slug]?.channels : undefined;
}
