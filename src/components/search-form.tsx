"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Coins,
  Compass,
  Globe2,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react";
import { AFRICAN_COUNTRIES, getCountryByCode } from "@/lib/countries";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { LanguageCode } from "@/types/database";

interface SearchFormProps {
  credits: number;
  defaultLanguage: LanguageCode;
}

export function SearchForm({ credits, defaultLanguage }: SearchFormProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [countryCode, setCountryCode] = useState("SN");
  const [location, setLocation] = useState("Dakar");
  const [maxResults, setMaxResults] = useState(20);
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCountry = getCountryByCode(countryCode);

  function handleCountryChange(code: string) {
    setCountryCode(code);
    const country = getCountryByCode(code);
    if (country) {
      setLanguage(country.defaultLanguage);
      if (country.suggestedCities[0]) {
        setLocation(country.suggestedCities[0]);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          location,
          country_code: countryCode,
          max_results: maxResults,
          language,
        }),
      });

      const data = (await res.json()) as {
        search?: { id: string };
        error?: string;
      };

      if (!res.ok || !data.search) {
        setError(data.error || "Impossible de lancer la recherche.");
        setSubmitting(false);
        return;
      }

      router.push(`/search/${data.search.id}`);
    } catch {
      setError("Erreur réseau. Vérifiez votre connexion.");
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 animate-fade-up">
      {/* Left: Form */}
      <Card className="shadow-soft lg:col-span-7">
        <CardHeader>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600">
            <Compass className="h-4 w-4" /> Scraper Google Maps via Apify
          </div>
          <CardTitle className="text-2xl font-extrabold">
            Nouvelle campagne B2B
          </CardTitle>
          <CardDescription>
            Définissez votre secteur et la ville africaine ciblée. Tout surplus
            non trouvé est automatiquement remboursé.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="query">Activité ou secteur ciblé</Label>
              <Input
                id="query"
                required
                placeholder="Ex : restaurants, cliniques dentaires, agences immobilières..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  "restaurants",
                  "cliniques",
                  "boulangeries",
                  "hôtels",
                  "pharmacies",
                  "salons de coiffure",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuery(preset)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="country">Pays africain</Label>
                <select
                  id="country"
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30"
                >
                  {AFRICAN_COUNTRIES.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name} ({country.dialCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Ville / Zone</Label>
                <Input
                  id="location"
                  required
                  placeholder="Ex : Dakar"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                {selectedCountry && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedCountry.suggestedCities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setLocation(city)}
                        className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:border-sky-300 hover:text-sky-700"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="maxResults">Volume max (1–200 leads)</Label>
                <Input
                  id="maxResults"
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={maxResults}
                  onChange={(e) =>
                    setMaxResults(
                      Math.min(200, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                />
                <div className="flex gap-1.5 pt-0.5">
                  {[10, 20, 50, 100].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setMaxResults(val)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:border-sky-300 hover:text-sky-700"
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Langue des messages IA</Label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30"
                >
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                  <option value="pt">Portugais</option>
                </select>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || credits < maxResults}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Lancement du
                  scraping...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Lancer l&apos;extraction
                  Google Maps
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right: Live Campaign Summary Card */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-sky-50/70 p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
              Aperçu de la campagne
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
              {selectedCountry?.dialCode || "+221"}
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-4">
            <p className="text-xs text-slate-400">Requête Google Maps</p>
            <p className="mt-1 text-lg font-extrabold text-slate-950">
              {query.trim() || "restaurants"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-sky-600" />
                {location.trim() || "Dakar"},{" "}
                {selectedCountry?.name || countryCode}
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe2 className="h-3.5 w-3.5 text-emerald-600" />
                Langue : {language.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200/70 bg-white p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Crédits réservés</span>
              <span className="font-mono font-bold text-slate-900">
                {maxResults} crédits
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Votre solde actuel</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-sky-700">
                <Coins className="h-3.5 w-3.5" /> {credits} crédits
              </span>
            </div>
            {credits < maxResults && (
              <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800">
                Solde insuffisant : réduisez le volume à {credits} ou rechargez
                vos crédits.
              </p>
            )}
          </div>

          <ul className="mt-5 space-y-2 text-xs text-slate-600">
            {[
              "Numéros convertis automatiquement en E.164",
              "Suppression des doublons et fiches fermées",
              "Remboursement immédiat si moins de résultats trouvés",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
