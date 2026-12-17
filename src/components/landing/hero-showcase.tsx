"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTab = "maps" | "whatsapp" | "sms" | "facebook" | "csv";

const TABS: Array<{
  id: PreviewTab;
  label: string;
  icon: typeof MapPin;
}> = [
  { id: "maps", label: "Google Maps", icon: MapPin },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "sms", label: "SMS", icon: Smartphone },
  { id: "facebook", label: "Facebook", icon: Share2 },
  { id: "csv", label: "Export CSV", icon: FileSpreadsheet },
];

const SAMPLE_LEADS = [
  {
    name: "L'avenue boulangerie",
    city: "Dakar, SN",
    phone: "+221 77 092 41 46",
    rating: "4.4",
    signal: "Sans site web",
  },
  {
    name: "Clinique Les Cocotiers",
    city: "Abidjan, CI",
    phone: "+225 07 08 42 19 30",
    rating: "3.8",
    signal: "Note < 4",
  },
  {
    name: "Boulangerie Étoile d'Or",
    city: "Douala, CM",
    phone: "+237 6 91 24 55 18",
    rating: "4.6",
    signal: "Page Facebook",
  },
];

const CHART_POINTS = [
  { month: "Juil", rate: "11%", x: 14, y: 150 },
  { month: "Août", rate: "14%", x: 102, y: 132 },
  { month: "Sept", rate: "16%", x: 190, y: 118 },
  { month: "Oct", rate: "19%", x: 278, y: 88 },
  { month: "Nov", rate: "22%", x: 366, y: 56 },
  { month: "Déc", rate: "24%", x: 446, y: 26 },
];

export function HeroShowcase() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("maps");
  const [hoveredPoint, setHoveredPoint] = useState<number>(5);

  return (
    <div id="demo" className="relative mx-auto mt-14 max-w-5xl px-1 sm:px-0 animate-fade-up">
      {/* Subtle outer halo */}
      <div className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-b from-sky-200/30 via-emerald-100/20 to-transparent blur-2xl" />

      {/* Main glass stage */}
      <div className="glass-panel relative grid gap-5 rounded-[30px] border border-slate-200/80 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left Panel: Hubs connectés & Recommandation IA */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-slate-50/75 p-5 text-left lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold tracking-tight text-slate-900">
                Hubs connectés
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Apify + Claude actifs
              </span>
            </div>

            {/* AI Recommendation soft mint/sky gradient card */}
            <div className="mt-4 rounded-2xl border border-sky-200/70 bg-gradient-to-br from-emerald-50/90 via-sky-50/90 to-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Recommandation IA
                </span>
                <span className="rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/60">
                  Dakar · SN
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                18 commerces à <strong className="text-slate-900">Dakar</strong>{" "}
                n&apos;ont pas encore de site web. L&apos;agent recommande une
                accroche WhatsApp axée sur la prise de commande directe.
              </p>
              <Link
                href="/search/new"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 transition-colors hover:text-sky-700"
              >
                Lancer cette campagne <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Interactive Preview Panel controlled by Bottom Floating Pill */}
          <div className="mt-4 min-h-[168px] rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            {activeTab === "maps" && (
              <div className="space-y-2 animate-fade-up">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>LEADS GOOGLE MAPS</span>
                  <span className="text-sky-600">E.164 validé</span>
                </div>
                {SAMPLE_LEADS.map((lead) => (
                  <div
                    key={lead.name}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-1.5 text-xs transition-colors hover:border-sky-200 hover:bg-sky-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {lead.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-slate-500">
                        {lead.city} · {lead.phone}
                      </p>
                    </div>
                    <span className="ml-2 inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/60">
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                      {lead.rating}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "whatsapp" && (
              <div className="space-y-2 animate-fade-up">
                <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700">
                  <span>WHATSAPP PERSONNALISÉ</span>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px]">
                    342 car.
                  </span>
                </div>
                <p className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-2.5 text-xs leading-relaxed text-slate-700">
                  Bonjour L&apos;avenue boulangerie 👋 Votre adresse à Dakar
                  brille avec 4,4/5 d&apos;avis. Comme vous n&apos;avez pas
                  encore de site web, nous créons votre vitrine + commande
                  WhatsApp en 7 jours. Intéressé ? — Abou
                </p>
                <div className="flex items-center justify-end gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <Send className="h-3 w-3" /> Lien wa.me/+221770924146 prêt
                </div>
              </div>
            )}

            {activeTab === "sms" && (
              <div className="space-y-2.5 animate-fade-up">
                <div className="flex items-center justify-between text-[11px] font-semibold text-sky-700">
                  <span>SMS STRICT ≤ 160 CARACTÈRES</span>
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px]">
                    123 / 160
                  </span>
                </div>
                <p className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  Boulangerie L&apos;avenue : vitrine web + commandes WhatsApp en
                  7j. Boostez vos ventes à Dakar ! Échangeons ? — Abou
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-3/4 rounded-full bg-sky-500" />
                </div>
              </div>
            )}

            {activeTab === "facebook" && (
              <div className="space-y-2 animate-fade-up">
                <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700">
                  <span>FACEBOOK MESSENGER</span>
                  <span>Copie 1 clic</span>
                </div>
                <p className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-2.5 text-xs leading-relaxed text-slate-700">
                  Bonsoir ! Nous avons remarqué que L&apos;avenue boulangerie
                  pâtisserie à Dakar brille avec 4,4/5 d&apos;avis, mais n&apos;a
                  pas encore de présence web. Parlons-en cette semaine ? — Abou
                </p>
              </div>
            )}

            {activeTab === "csv" && (
              <div className="space-y-2 animate-fade-up">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>EXPORT EXCEL UTF-8 (BOM + ;)</span>
                  <span className="text-emerald-600">18 colonnes</span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200/70 bg-slate-950 p-3 font-mono text-[10px] leading-relaxed text-sky-200">
                  <span className="text-slate-400">
                    Nom;Catégorie;Ville;Téléphone (E.164);Statut
                  </span>
                  <br />
                  &quot;L&apos;avenue boulangerie&quot;;&quot;Boulangerie&quot;;&quot;Dakar&quot;;&quot;+221770924146&quot;;&quot;généré&quot;
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Interactive Response Rate Growth Chart + Floating +24% Card */}
        <div className="relative flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 text-left lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 pr-0 sm:pr-48">
            <div>
              <h3 className="text-sm font-bold tracking-tight text-slate-900">
                Croissance du taux de réponse
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Performance des campagnes multi-canal · 6 derniers mois
              </p>
            </div>
          </div>

          {/* Floating Growth Velocity Card overlapping top-right corner */}
          <div className="animate-float-slow mt-4 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-soft backdrop-blur sm:absolute sm:-right-4 sm:-top-5 sm:mt-0 sm:w-52">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-slate-500">
                Vélocité de croissance
              </p>
              <TrendingUp className="h-3.5 w-3.5 text-sky-600" />
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-slate-950">
                +{CHART_POINTS[hoveredPoint].rate}
              </span>
              <svg
                viewBox="0 0 72 28"
                className="h-7 w-16 overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M2 23 C14 22, 18 16, 28 17 C38 18, 44 10, 54 11 C61 12, 66 5, 70 3"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-emerald-400 via-sky-500 to-blue-600 transition-all duration-300" />
            </div>
          </div>

          {/* Interactive SVG Area Chart */}
          <div className="mt-6 flex-1">
            <svg
              viewBox="0 0 460 190"
              className="h-48 w-full overflow-visible sm:h-56"
              aria-label="Graphique de progression des réponses"
            >
              <defs>
                <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[35, 75, 115, 155].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="460"
                  y2={y}
                  stroke="#F1F5F9"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
              ))}

              <path
                d="M 14 150 C 58 146, 72 135, 102 132 C 138 128, 156 122, 190 118 C 232 112, 248 94, 278 88 C 318 80, 336 62, 366 56 C 402 48, 424 32, 446 26 L 446 168 L 14 168 Z"
                fill="url(#chartFill)"
              />
              <path
                d="M 14 150 C 58 146, 72 135, 102 132 C 138 128, 156 122, 190 118 C 232 112, 248 94, 278 88 C 318 80, 336 62, 366 56 C 402 48, 424 32, 446 26"
                fill="none"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {CHART_POINTS.map((pt, idx) => {
                const isSelected = hoveredPoint === idx;
                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setHoveredPoint(idx)}
                    className="cursor-pointer"
                  >
                    <text
                      x={pt.x}
                      y={184}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-medium"
                    >
                      {pt.month}
                    </text>
                    {isSelected && (
                      <line
                        x1={pt.x}
                        y1={pt.y}
                        x2={pt.x}
                        y2={168}
                        stroke="#93C5FD"
                        strokeDasharray="3 3"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? "#2563EB" : "#FFFFFF"}
                      stroke="#2563EB"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}
            </svg>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Leads dédoublonnés &amp; normalisés E.164
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                WhatsApp · SMS · Facebook
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Floating Action Pill Bar (mirroring the reference bottom toolbar) */}
      <div className="relative z-10 mx-auto -mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-soft backdrop-blur-md">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm",
                isActive
                  ? "bg-slate-950 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
