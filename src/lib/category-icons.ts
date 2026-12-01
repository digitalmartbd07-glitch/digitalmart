import {
  AppWindow,
  Box,
  Cable,
  Camera,
  Cctv,
  CircuitBoard,
  Computer,
  Cpu,
  Fan,
  Fingerprint,
  Gamepad2,
  Gpu,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Mouse,
  Network,
  Package,
  PlugZap,
  Printer,
  Router,
  Speaker,
  Watch,
  Wifi,
  type LucideIcon,
} from "lucide-react";

const iconRules: { test: RegExp; Icon: LucideIcon }[] = [
  { test: /motherboard/i, Icon: CircuitBoard },
  { test: /components|parts/i, Icon: CircuitBoard },
  { test: /graphic|\bgpu\b|vga/i, Icon: Gpu },
  { test: /\bssd\b|storage|drive|memory card/i, Icon: HardDrive },
  { test: /memory|\bram\b/i, Icon: MemoryStick },
  { test: /cooler|\bfan\b/i, Icon: Fan },
  { test: /processor|\bcpu\b/i, Icon: Cpu },
  { test: /power supply|\bups\b|battery/i, Icon: PlugZap },
  { test: /gaming|console/i, Icon: Gamepad2 },
  { test: /laptop|ultrabook|notebook/i, Icon: Laptop },
  { test: /desktop|\bpc\b/i, Icon: Computer },
  { test: /monitor|display|screen/i, Icon: Monitor },
  { test: /keyboard/i, Icon: Keyboard },
  { test: /\bmouse\b/i, Icon: Mouse },
  { test: /headset|headphone|earbud|audio/i, Icon: Headphones },
  { test: /speaker/i, Icon: Speaker },
  { test: /router|wi-?fi|adapter/i, Icon: Router },
  { test: /printer|ink/i, Icon: Printer },
  { test: /watch|wearable|fitness|band/i, Icon: Watch },
  { test: /cc camera|cctv|surveillance|recorder|nvr|dome|ip camera/i, Icon: Cctv },
  { test: /camera/i, Icon: Camera },
  { test: /\bcase\b/i, Icon: Box },
  { test: /attendance|biometric|fingerprint/i, Icon: Fingerprint },
  { test: /aiot|\biot\b|smart home/i, Icon: Network },
  { test: /software|licen[cs]e/i, Icon: AppWindow },
  { test: /accessor|hub|dock|cable/i, Icon: Cable },
  { test: /network/i, Icon: Wifi },
];

export function iconFor(name: string, slug = ""): LucideIcon {
  const haystack = `${name} ${slug.replace(/-/g, " ")}`;
  for (const rule of iconRules) {
    if (rule.test.test(haystack)) return rule.Icon;
  }
  return Package;
}
