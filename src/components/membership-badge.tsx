import { Crown, Gem, Medal, Sparkles, type LucideIcon } from "lucide-react";
import { tierById, type TierId } from "@/lib/tiers";
import { cn } from "@/lib/utils";

const ICONS: Record<TierId, LucideIcon> = {
  silver: Medal,
  gold: Crown,
  platinum: Sparkles,
  diamond: Gem,
};

export function TierIcon({ id, size = 12, className }: { id: TierId; size?: number; className?: string }) {
  const Icon = ICONS[id];
  return <Icon size={size} className={className} />;
}

export function MembershipBadge({
  tier,
  className,
  showIcon = true,
}: {
  tier: TierId;
  className?: string;
  showIcon?: boolean;
}) {
  const info = tierById(tier);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1",
        info.chip,
        className
      )}
    >
      {showIcon && <TierIcon id={tier} />}
      {info.label}
    </span>
  );
}
