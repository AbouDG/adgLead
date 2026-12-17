"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, MessageCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Profile } from "@/types/database";

export function SettingsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [companyName, setCompanyName] = useState(profile.company_name ?? "");
  const [senderName, setSenderName] = useState(profile.sender_name ?? "");
  const [offerDescription, setOfferDescription] = useState(
    profile.offer_description ?? ""
  );
  const [tone, setTone] = useState(profile.tone || "chaleureux");
  const [defaultLanguage, setDefaultLanguage] = useState(
    profile.default_language || "fr"
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          company_name: companyName,
          sender_name: senderName,
          offer_description: offerDescription,
          tone,
          default_language: defaultLanguage,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Erreur lors de la sauvegarde.");
      } else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 animate-fade-up">
      <Card className="shadow-soft lg:col-span-7">
        <CardHeader>
          <CardTitle>Identité commerciale</CardTitle>
          <CardDescription>
            L&apos;agent Claude utilise ces données vérifiées pour rédiger des
            messages réalistes et personnalisés sans rien inventer.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {saved && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Profil enregistré avec
                succès.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Nom complet</Label>
                <Input
                  id="fullName"
                  placeholder="Ex : Abou Diallo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyName">Nom de l&apos;entreprise</Label>
                <Input
                  id="companyName"
                  placeholder="Ex : Teranga Digital"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="senderName">
                Signature utilisée dans les messages
              </Label>
              <Input
                id="senderName"
                placeholder="Ex : Abou — Teranga Digital"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="offerDescription">
                Description de votre offre
              </Label>
              <Textarea
                id="offerDescription"
                rows={4}
                placeholder="Ex : Nous créons des sites web avec commande WhatsApp et gestion des avis Google pour les restaurants et commerces à Dakar, livrés en 7 jours."
                value={offerDescription}
                onChange={(e) => setOfferDescription(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tone">Ton des messages</Label>
                <select
                  id="tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="chaleureux">
                    Chaleureux &amp; respectueux
                  </option>
                  <option value="professionnel">
                    Professionnel &amp; sobre
                  </option>
                  <option value="direct">Direct &amp; orienté résultat</option>
                  <option value="consultatif">Consultatif &amp; conseil</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultLanguage">Langue par défaut</Label>
                <select
                  id="defaultLanguage"
                  value={defaultLanguage}
                  onChange={(e) =>
                    setDefaultLanguage(e.target.value as "fr" | "en" | "pt")
                  }
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                  <option value="pt">Portugais</option>
                </select>
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Enregistrer les réglages
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Live Preview */}
      <div className="lg:col-span-5">
        <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-sky-50/70 p-6 shadow-soft">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <MessageCircle className="h-4 w-4" /> Aperçu du rendu IA
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Exemple indicatif basé sur votre configuration actuelle :
          </p>

          <div className="mt-4 rounded-2xl border border-slate-200/70 bg-white p-4 text-xs leading-relaxed text-slate-700 shadow-xs">
            <p>
              Bonjour L&apos;avenue boulangerie 👋 Votre établissement à Dakar
              se démarque déjà auprès de vos clients.
            </p>
            <p className="mt-2">
              {offerDescription.trim() ||
                "Nous accompagnons les commerces locaux avec des solutions digitales simples pour capter plus de clients."}
            </p>
            <p className="mt-2">
              Souhaitez-vous que nous en discutions brièvement cette semaine ?
            </p>
            <p className="mt-3 font-semibold text-slate-900">
              {senderName.trim() ||
                fullName.trim() ||
                companyName.trim() ||
                "Votre signature"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
