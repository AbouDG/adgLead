"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coins,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { CreditsBadge } from "@/components/credits-badge";
import { cn } from "@/lib/utils";

interface AppShellProps {
  userEmail: string;
  credits: number;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Recherches", icon: LayoutDashboard },
  { href: "/search/new", label: "Nouvelle", icon: PlusCircle },
  { href: "/credits", label: "Crédits", icon: Coins },
  { href: "/settings", label: "Profil", icon: Settings },
];

export function AppShell({ userEmail, credits, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <BrandLogo size="sm" href="/dashboard" />
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
            B2B
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all",
                    active
                      ? "bg-sky-50/90 text-sky-700 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.16)]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-sky-600" />
                  )}
                  <Icon className="h-4 w-4" />
                  {item.label === "Recherches"
                    ? "Mes recherches"
                    : item.label === "Nouvelle"
                      ? "Nouvelle recherche"
                      : item.label === "Crédits"
                        ? "Crédits & Packs"
                        : "Profil vendeur"}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="rounded-2xl border border-slate-200/70 bg-gradient-to-br from-slate-50 to-sky-50/50 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Crédits
                </p>
                <Link
                  href="/credits"
                  className="text-[11px] font-semibold text-sky-600 hover:underline"
                >
                  Recharger
                </Link>
              </div>
              <div className="mt-2">
                <CreditsBadge
                  credits={credits}
                  className="w-full justify-center bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
              <span
                className="truncate text-xs font-medium text-slate-600"
                title={userEmail}
              >
                {userEmail}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Se déconnecter"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Topbar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-lg lg:hidden">
        <BrandLogo size="sm" href="/dashboard" />
        <div className="flex items-center gap-2">
          <CreditsBadge credits={credits} />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl border border-slate-200 p-2 text-slate-600"
            aria-label="Menu"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Slide-down Menu */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-14 z-20 border-b border-slate-200 bg-white/95 p-4 shadow-soft backdrop-blur lg:hidden">
          <div className="flex items-center justify-between">
            <span className="truncate text-xs font-medium text-slate-500">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" /> Déconnexion
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (Thumb-friendly navigation) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200/90 bg-white/95 px-2 py-1.5 backdrop-blur-lg lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-colors",
                active ? "text-sky-600" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
