"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  Share2,
  Smartphone,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { buildSmsLink, buildWhatsAppLink, cn } from "@/lib/utils";
import type {
  LeadWithMessages,
  MessageChannel,
  MessageRecord,
} from "@/types/database";

interface LeadDrawerProps {
  lead: LeadWithMessages | null;
  onClose: () => void;
  onMessageUpdated: (updated: MessageRecord) => void;
}

const CHANNEL_META: Record<
  MessageChannel,
  { label: string; icon: typeof MessageCircle; accent: string }
> = {
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    accent: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  sms: {
    label: "SMS (max 160 car.)",
    icon: Smartphone,
    accent: "text-sky-700 bg-sky-50 border-sky-200",
  },
  facebook: {
    label: "Facebook Messenger",
    icon: Share2,
    accent: "text-indigo-700 bg-indigo-50 border-indigo-200",
  },
};

export function LeadDrawer({
  lead,
  onClose,
  onMessageUpdated,
}: LeadDrawerProps) {
  const [drafts, setDrafts] = useState<Partial<Record<MessageChannel, string>>>(
    {}
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedChannel, setCopiedChannel] = useState<MessageChannel | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!lead) return;
    setDrafts({
      whatsapp: lead.messages.whatsapp?.content ?? "",
      sms: lead.messages.sms?.content ?? "",
      facebook: lead.messages.facebook?.content ?? "",
    });
    setError(null);
  }, [lead]);

  if (!lead) return null;

  async function saveMessage(
    msg: MessageRecord,
    updates: { content?: string; status?: "generated" | "edited" | "sent" }
  ) {
    setSavingId(msg.id);
    setError(null);
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = (await res.json()) as {
        message?: MessageRecord;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setError(data.error || "Impossible de sauvegarder le message.");
        return;
      }
      onMessageUpdated(data.message);
    } catch {
      setError("Erreur réseau lors de la sauvegarde.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleCopyFacebook(content: string, facebookUrl: string | null) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedChannel("facebook");
      setTimeout(() => setCopiedChannel(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
    if (facebookUrl) {
      window.open(facebookUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]">
      <div
        className="animate-slide-in-right flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        role="dialog"
        aria-label={`Détails de ${lead.name}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 p-5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-950">
              {lead.name}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {lead.category || "Entreprise"} · {lead.city || ""}{" "}
              {lead.country_code ? `(${lead.country_code})` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Lead Facts */}
          <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-sky-50/40 p-4 text-xs text-slate-600">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(lead.phone_e164 || lead.phone_raw) && (
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-mono font-semibold text-slate-800">
                    {lead.phone_e164 || lead.phone_raw}
                  </span>
                </div>
              )}

              {lead.email && (
                <div className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                  <a
                    href={`mailto:${lead.email}`}
                    className="truncate font-medium text-sky-700 hover:underline"
                  >
                    {lead.email}
                  </a>
                </div>
              )}

              {lead.website && (
                <div className="flex items-center gap-2 truncate">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <a
                    href={lead.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate font-medium text-sky-700 hover:underline"
                  >
                    {lead.website}
                  </a>
                </div>
              )}

              {lead.rating !== null && (
                <div className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-800">
                    {lead.rating}/5
                  </span>
                  <span className="text-slate-400">
                    ({lead.reviews_count ?? 0} avis)
                  </span>
                </div>
              )}
            </div>

            {lead.address && (
              <div className="mt-2.5 flex items-start gap-2 border-t border-slate-200/70 pt-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{lead.address}</span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {!lead.website && (
                <Badge variant="warning">Signal : Sans site web</Badge>
              )}
              {lead.rating !== null && lead.rating < 4 && (
                <Badge variant="warning">Signal : Note &lt; 4/5</Badge>
              )}
              {lead.maps_url && (
                <a
                  href={lead.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Voir sur Maps <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Channel Message Cards */}
          {(["whatsapp", "sms", "facebook"] as MessageChannel[]).map(
            (channel) => {
              const msg = lead.messages[channel];
              const meta = CHANNEL_META[channel];
              const Icon = meta.icon;
              const draft = drafts[channel] ?? "";
              const isSaving = msg ? savingId === msg.id : false;
              const isDirty = msg ? draft !== msg.content : false;

              return (
                <div
                  key={channel}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        meta.accent
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>

                    <div className="flex items-center gap-2">
                      {channel === "sms" && msg && (
                        <span
                          className={cn(
                            "font-mono text-[11px] font-semibold",
                            draft.length > 160
                              ? "text-red-600"
                              : "text-slate-400"
                          )}
                        >
                          {draft.length} / 160
                        </span>
                      )}
                      {msg && (
                        <Badge
                          variant={
                            msg.status === "sent"
                              ? "success"
                              : msg.status === "edited"
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {msg.status === "sent"
                            ? "Envoyé"
                            : msg.status === "edited"
                              ? "Modifié"
                              : "Généré"}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {!msg ? (
                    <p className="mt-3 text-xs text-slate-400">
                      Aucun message généré pour ce canal. Sélectionnez ce lead
                      et cliquez sur « Générer les messages ».
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <Textarea
                        rows={channel === "sms" ? 3 : 5}
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [channel]: e.target.value,
                          }))
                        }
                      />

                      {channel === "sms" && (
                        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              "h-full transition-all",
                              draft.length > 160 ? "bg-red-500" : "bg-sky-500"
                            )}
                            style={{
                              width: `${Math.min(100, (draft.length / 160) * 100)}%`,
                            }}
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {isDirty && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isSaving}
                              onClick={() =>
                                saveMessage(msg, {
                                  content: draft,
                                  status: "edited",
                                })
                              }
                            >
                              {isSaving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              Enregistrer
                            </Button>
                          )}

                          {msg.status !== "sent" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={isSaving}
                              onClick={() =>
                                saveMessage(msg, {
                                  content: isDirty ? draft : undefined,
                                  status: "sent",
                                })
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Marquer envoyé
                            </Button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {channel === "whatsapp" && lead.phone_e164 && (
                            <a
                              href={buildWhatsAppLink(lead.phone_e164, draft)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button size="sm" variant="whatsapp">
                                <MessageCircle className="h-3.5 w-3.5" />
                                Ouvrir WhatsApp
                              </Button>
                            </a>
                          )}

                          {channel === "sms" && lead.phone_e164 && (
                            <a href={buildSmsLink(lead.phone_e164, draft)}>
                              <Button size="sm" variant="default">
                                <Smartphone className="h-3.5 w-3.5" />
                                Ouvrir SMS
                              </Button>
                            </a>
                          )}

                          {channel === "facebook" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleCopyFacebook(draft, lead.facebook_url)
                              }
                            >
                              {copiedChannel === "facebook" ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {lead.facebook_url
                                ? "Copier & Ouvrir Page"
                                : "Copier le message"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}
