import Link from "next/link";
import {
  ArrowRight,
  Check,
  CreditCard,
  Download,
  Globe2,
  MapPinned,
  MessageSquareText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { HeroShowcase } from "@/components/landing/hero-showcase";
import { Button } from "@/components/ui/button";
import { CREDIT_PACKS } from "@/lib/pricing";
import { formatXof } from "@/lib/utils";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Floating Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />

          <nav className="hidden items-center gap-1 rounded-full border border-slate-200/70 bg-slate-50/80 p-1 text-xs font-semibold text-slate-600 md:flex">
            <a
              href="#fonctionnalites"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-slate-950"
            >
              Fonctionnalités
            </a>
            <a
              href="#etapes"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-slate-950"
            >
              Comment ça marche
            </a>
            <a
              href="#tarifs"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-slate-950"
            >
              Tarifs
            </a>
            <a
              href="#conformite"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-white hover:text-slate-950"
            >
              Conformité
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Se connecter
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm">
                Démarrer <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with ethereal sky-blue & mint aura */}
      <section className="hero-aura relative overflow-hidden pb-24 pt-14 sm:pt-20">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Agent IA multi-canal v2.0 · 20 crédits offerts à l&apos;inscription
          </div>

          <h1 className="mx-auto mt-7 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.75rem] lg:leading-[1.06]">
            La façon la plus intelligente de{" "}
            <span className="bg-gradient-to-r from-[#0284C7] via-[#2563EB] to-[#0EA5E9] bg-clip-text text-transparent">
              générer des leads B2B en Afrique
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Saisissez une activité et une ville (ex. <em>restaurants, Dakar</em>).
            adgLead collecte les fiches Google Maps vérifiées, normalise les
            numéros au format E.164 et rédige vos messages WhatsApp, SMS et
            Facebook par IA.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login">
              <Button size="lg" className="px-7">
                Démarrer gratuitement <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a
              href="#demo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-5 py-3 text-sm font-semibold text-slate-800 backdrop-blur transition-all hover:border-slate-300 hover:bg-white"
            >
              Voir la démo en direct <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          {/* Interactive Hero Product Stage */}
          <HeroShowcase />

          {/* African Hubs Ticker */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>20+ marchés couverts :</span>
            {["Dakar", "Abidjan", "Douala", "Lagos", "Casablanca", "Nairobi", "Kigali"].map(
              (city) => (
                <span key={city} className="text-slate-600">
                  {city}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="etapes" className="border-t border-slate-100 bg-slate-50/50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              Workflow automatisé
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              De Google Maps au premier message envoyé en 3 étapes
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: MapPinned,
                title: "Extraction Google Maps ciblée",
                desc: "Choisissez votre activité, votre ville et votre pays africain. Notre pipeline Apify collecte téléphones, emails, sites web, notes et pages sociales en direct.",
              },
              {
                step: "02",
                icon: Sparkles,
                title: "Rédaction IA contextualisée",
                desc: "Par lots de 10, notre agent Claude adapte chaque accroche selon la ville, l'absence de site ou la note Google (WhatsApp, SMS ≤ 160 car., Facebook).",
              },
              {
                step: "03",
                icon: Download,
                title: "Envoi mobile & Export CSV",
                desc: "Déclenchez WhatsApp ou SMS en un clic depuis votre téléphone ou exportez un fichier CSV UTF-8 prêt pour Excel français.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-50 to-emerald-50 text-sky-600 ring-1 ring-sky-100">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-500">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Grid: Built for Africa */}
      <section id="fonctionnalites" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
                Conçu pour le terrain africain
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Chaque détail pensé pour vos taux de conversion locaux
              </h2>
            </div>
            <Link href="/login">
              <Button>
                Tester avec 20 crédits offerts <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-12">
            {/* Bento Card 1 */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:col-span-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Smartphone className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-950">
                Normalisation télécoms E.164 automatique
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Chaque numéro local est validé et converti avec l&apos;indicatif
                du pays ciblé pour fonctionner immédiatement avec{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                  wa.me
                </code>{" "}
                et l&apos;application SMS.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { flag: "🇸🇳 SN", num: "+221 77..." },
                  { flag: "🇨🇮 CI", num: "+225 07..." },
                  { flag: "🇨🇲 CM", num: "+237 69..." },
                  { flag: "🇲🇦 MA", num: "+212 66..." },
                ].map((c) => (
                  <div
                    key={c.flag}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 font-mono text-xs"
                  >
                    <span className="block font-sans font-semibold text-slate-700">
                      {c.flag}
                    </span>
                    <span className="text-sky-600">{c.num}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento Card 2 */}
            <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-sky-50/60 p-6 shadow-sm md:col-span-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-950">
                Paiement Mobile via PayDunya
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Achetez vos crédits en FCFA (XOF) avec vos moyens de paiement
                locaux, sans carte bancaire internationale obligatoire.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Wave", "Orange Money", "Free Money", "Carte Visa/MC"].map(
                  (pm) => (
                    <span
                      key={pm}
                      className="rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs"
                    >
                      {pm}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Bento Card 3 */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:col-span-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-950">
                Détecteur de signaux commerciaux
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                L&apos;IA repère automatiquement les opportunités concrètes :
                absence de site web, note Google inférieure à 4/5 ou manque de
                présence sociale.
              </p>
            </div>

            {/* Bento Card 4 */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:col-span-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-950">
                Temps réel &amp; remboursement automatique du surplus
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Suivez la progression du scraping en direct grâce à Supabase
                Realtime. Si vous demandez 50 leads et qu&apos;une zone n&apos;en
                contient que 32, les 18 crédits restants vous sont
                automatiquement remboursés.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing in XOF */}
      <section id="tarifs" className="border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              Tarifs transparents en FCFA (XOF)
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Payez uniquement à l&apos;usage, sans abonnement bloquant
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              1 crédit = 1 lead collecté ou 1 lead généré par l&apos;IA (tous
              canaux confondus). 20 crédits offerts dès l&apos;inscription.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {CREDIT_PACKS.map((pack) => {
              const highlighted = pack.id === "growth-500";
              return (
                <div
                  key={pack.id}
                  className={
                    highlighted
                      ? "relative flex flex-col justify-between rounded-3xl border-2 border-sky-500 bg-white p-6 shadow-soft"
                      : "relative flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm"
                  }
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-950">
                        {pack.name}
                      </h3>
                      {pack.badge && (
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
                          {pack.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {pack.description}
                    </p>
                    <div className="mt-5">
                      <span className="text-3xl font-extrabold tracking-tight text-slate-950">
                        {formatXof(pack.amountXof)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs font-medium text-slate-500">
                      {pack.credits} crédits · {pack.unitPriceXof} FCFA / crédit
                    </p>

                    <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                      {pack.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link href="/credits" className="mt-8 block">
                    <Button
                      variant={highlighted ? "default" : "outline"}
                      className="w-full"
                    >
                      Choisir {pack.name}
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compliance */}
      <section id="conformite" className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-sky-50/50 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm ring-1 ring-slate-200/60">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Prospection B2B responsable &amp; protection des données
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  adgLead collecte exclusivement des données professionnelles
                  publiques d&apos;entreprises référencées sur Google Maps.
                  L&apos;utilisation des messages générés doit respecter les
                  réglementations locales applicables (Loi sénégalaise n° 2008-12
                  / CDP, Loi ivoirienne n° 2013-450 / ARTCI, Nigeria Data
                  Protection Act — NDPA). Chaque recherche et ses leads
                  peuvent être supprimés définitivement en un clic.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5 text-xs">
              <Globe2 className="h-3.5 w-3.5 text-sky-600" /> Dakar · Abidjan · Douala · Lagos · Casablanca
            </span>
          </div>
          <p className="text-xs">
            © {new Date().getFullYear()} adgLead. Tous droits réservés.
          </p>
        </div>
      </footer>
    </div>
  );
}
