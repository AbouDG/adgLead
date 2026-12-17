import Link from "next/link";
import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";

interface CreditsBadgeProps {
  credits: number;
  className?: string;
}

export function CreditsBadge({ credits, className }: CreditsBadgeProps) {
  const isLow = credits < 10;
  return (
    <Link
      href="/credits"
      className={cn(
        "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
        isLow
          ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
          : "border-sky-200 bg-sky-50/80 text-sky-800 hover:bg-sky-100",
        className
      )}
    >
      <Coins className="h-3.5 w-3.5" />
      <span>{credits} crédits</span>
    </Link>
  );
}
