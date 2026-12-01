export type TierId = "silver" | "gold" | "platinum" | "diamond";

export type TierInfo = {
  id: TierId;
  label: string;
  tagline: string;
  /** Lifetime spend needed (BDT) to qualify automatically. */
  spend: number;
  /** Reward points needed to qualify automatically. */
  points: number;
  chip: string;
  bar: string;
};

export const TIERS: TierInfo[] = [
  {
    id: "silver",
    label: "Silver",
    tagline: "Every new account starts here — earn points on every order.",
    spend: 0,
    points: 0,
    chip: "bg-slate-100 text-slate-700 ring-slate-200",
    bar: "from-slate-400 to-slate-600",
  },
  {
    id: "gold",
    label: "Gold",
    tagline: "Priority order handling and faster support replies.",
    spend: 50_000,
    points: 1_000,
    chip: "bg-amber-50 text-amber-700 ring-amber-200",
    bar: "from-amber-400 to-orange-500",
  },
  {
    id: "platinum",
    label: "Platinum",
    tagline: "Early access to new stock and express delivery upgrades.",
    spend: 150_000,
    points: 3_000,
    chip: "bg-violet-50 text-violet-700 ring-violet-200",
    bar: "from-violet-400 to-indigo-500",
  },
  {
    id: "diamond",
    label: "Diamond",
    tagline: "Our top tier — members-only offers and a dedicated line.",
    spend: 400_000,
    points: 7_000,
    chip: "bg-cyan-50 text-cyan-700 ring-cyan-200",
    bar: "from-cyan-400 via-sky-500 to-indigo-500",
  },
];

export type Membership = {
  tier: TierInfo;
  next: TierInfo | null;
  spend: number;
  points: number;
  /** 0–100 progress towards the next tier (100 when already at the top). */
  progress: number;
  remainingSpend: number;
  remainingPoints: number;
};

export function tierById(id: TierId): TierInfo {
  return TIERS.find((tier) => tier.id === id) ?? TIERS[0];
}

/** Tiers are automatic: a shopper qualifies with either lifetime spend or reward points. */
export function membershipFor(input: { spend?: number; points?: number }): Membership {
  const spend = Math.max(0, Math.round(input.spend ?? 0));
  const points = Math.max(0, Math.round(input.points ?? 0));

  let index = 0;
  for (let i = 0; i < TIERS.length; i += 1) {
    const tier = TIERS[i];
    if (spend >= tier.spend || points >= tier.points) index = i;
  }

  const tier = TIERS[index];
  const next = TIERS[index + 1] ?? null;
  const remainingSpend = next ? Math.max(0, next.spend - spend) : 0;
  const remainingPoints = next ? Math.max(0, next.points - points) : 0;
  const progress = next
    ? Math.min(99, Math.max(2, Math.round(Math.max(spend / next.spend, points / next.points) * 100)))
    : 100;

  return { tier, next, spend, points, progress, remainingSpend, remainingPoints };
}
