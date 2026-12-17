import Link from "next/link";
import { Compass } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
  size?: "sm" | "md";
}

export function BrandLogo({
  href = "/",
  className,
  size = "md",
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span
        className={cn(
          "relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-600 text-white shadow-sm ring-1 ring-black/5 transition-transform group-hover:scale-105",
          size === "sm" ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <Compass className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
      </span>
      <span
        className={cn(
          "font-bold tracking-tight text-slate-900",
          size === "sm" ? "text-lg" : "text-xl"
        )}
      >
        adg<span className="text-sky-600">Lead</span>
      </span>
    </Link>
  );
}
