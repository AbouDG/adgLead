import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  MapPin,
  PlusCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DeleteSearchButton } from "@/components/delete-search-button";
import { formatDateFr } from "@/lib/utils";
import type { SearchRecord, SearchStatus } from "@/types/database";

const STATUS_BADGE: Record<
  SearchStatus,
  { label: string; variant: "default" | "success" | "warning" | "destructive" }
> = {
  pending: { label: "En file", variant: "warning" },
  running: { label: "Scraping en cours", variant: "default" },
  succeeded: { label: "Terminée", variant: "success" },
  failed: { label: "Échouée", variant: "destructive" },
};

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: searches }, { data: profile }] = await Promise.all([
    supabase
      .from("searches")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("offer_description, credits, company_name")
      .eq("id", user!.id)
      .maybeSingle(),
  ]);

  const typedSearches = (searches ?? []) as SearchRecord[];
  const totalLeads = typedSearches.reduce(
    (sum, s) => sum + (s.results_count ?? 0),
    0
  );
  const completedCount = typedSearches.filter(
    (s) => s.status === "succeeded"
  ).length;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Tableau de bord
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pilotez vos campagnes Google Maps et suivez vos leads B2B extraits.
          </p>
        </div>
        <Link href="/search/new">
          <Button>
            <PlusCircle className="h-4 w-4" /> Nouvelle recherche
          </Button>
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          {
            label: "Recherches",
            value: typedSearches.length,
            icon: Compass,
            accent: "text-sky-600 bg-sky-50",
          },
          {
            label: "Leads extraits",
            value: totalLeads,
            icon: Users,
            accent: "text-indigo-600 bg-indigo-50",
          },
          {
            label: "Terminées",
            value: completedCount,
            icon: CheckCircle2,
            accent: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Crédits restants",
            value: profile?.credits ?? 0,
            icon: Coins,
            accent: "text-amber-600 bg-amber-50",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${kpi.accent}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">
                {kpi.value}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Seller Profile Nudge */}
      {!profile?.offer_description && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200/80 bg-gradient-to-r from-emerald-50/80 via-sky-50/80 to-white p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Personnalisez votre profil vendeur avant de générer
              </p>
              <p className="text-xs text-slate-600">
                Ajoutez votre offre et votre signature pour des messages
                WhatsApp, SMS et Facebook ultra-pertinents.
              </p>
            </div>
          </div>
          <Link href="/settings" className="shrink-0">
            <Button variant="outline" size="sm">
              Configurer mon profil
            </Button>
          </Link>
        </div>
      )}

      {/* Search History List */}
      {typedSearches.length === 0 ? (
        <Card className="border-dashed bg-white/80">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-50 to-emerald-50 text-sky-600 ring-1 ring-sky-100">
              <Compass className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Aucune recherche lancée pour le moment
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Essayez par exemple « restaurants » à « Dakar » ou « cliniques » à
              « Abidjan ». Vous disposez de {profile?.credits ?? 0} crédits.
            </p>
            <Link href="/search/new" className="mt-6">
              <Button>
                Lancer ma première recherche <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3.5">
          {typedSearches.map((search) => {
            const badge = STATUS_BADGE[search.status];
            return (
              <Card
                key={search.id}
                className="transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200/80 hover:shadow-soft"
              >
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/search/${search.id}`}
                        className="text-base font-bold text-slate-950 transition-colors hover:text-sky-600"
                      >
                        {search.query}
                      </Link>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <MapPin className="h-3.5 w-3.5 text-sky-500" />
                        {search.location}, {search.country_code}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDateFr(search.created_at)}
                      </span>
                      <span className="font-mono text-[11px]">
                        {search.status === "succeeded"
                          ? `${search.results_count} leads extraits`
                          : `Max ${search.max_results} demandés`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Link href={`/search/${search.id}`}>
                      <Button variant="outline" size="sm">
                        Ouvrir <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <DeleteSearchButton searchId={search.id} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
