"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Coins,
  Download,
  Loader2,
  Phone,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LeadsTable } from "@/components/leads-table";
import { LeadDrawer } from "@/components/lead-drawer";
import type {
  LeadRecord,
  LeadWithMessages,
  MessageChannel,
  MessageRecord,
  SearchRecord,
  SearchStatus,
} from "@/types/database";

interface SearchResultsClientProps {
  initialSearch: SearchRecord;
  initialLeads: LeadRecord[];
  initialMessages: MessageRecord[];
  initialCredits: number;
}

const STATUS_DISPLAY: Record<
  SearchStatus,
  { label: string; variant: "default" | "success" | "warning" | "destructive" }
> = {
  pending: { label: "En attente", variant: "warning" },
  running: { label: "Scraping Apify en cours...", variant: "default" },
  succeeded: { label: "Terminée", variant: "success" },
  failed: { label: "Échouée", variant: "destructive" },
};

export function SearchResultsClient({
  initialSearch,
  initialLeads,
  initialMessages,
  initialCredits,
}: SearchResultsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState<SearchRecord>(initialSearch);
  const [leads, setLeads] = useState<LeadRecord[]>(initialLeads);
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [credits, setCredits] = useState<number>(initialCredits);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [channels, setChannels] = useState<MessageChannel[]>([
    "whatsapp",
    "sms",
    "facebook",
  ]);
  const [syncing, setSyncing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);

  const leadsWithMessages = useMemo<LeadWithMessages[]>(() => {
    const byLead = new Map<
      string,
      Partial<Record<MessageChannel, MessageRecord>>
    >();
    for (const msg of messages) {
      const existing = byLead.get(msg.lead_id) ?? {};
      existing[msg.channel] = msg;
      byLead.set(msg.lead_id, existing);
    }
    return leads.map((lead) => ({
      ...lead,
      messages: byLead.get(lead.id) ?? {},
    }));
  }, [leads, messages]);

  const stats = useMemo(() => {
    const withPhone = leads.filter((l) => l.phone_e164 || l.phone_raw).length;
    const withoutWebsite = leads.filter((l) => !l.website).length;
    const withMessages = leadsWithMessages.filter(
      (l) => Object.keys(l.messages).length > 0
    ).length;
    return { withPhone, withoutWebsite, withMessages };
  }, [leads, leadsWithMessages]);

  const activeLead = useMemo(
    () => leadsWithMessages.find((l) => l.id === activeLeadId) ?? null,
    [leadsWithMessages, activeLeadId]
  );

  const refreshMessages = useCallback(async (leadIds: string[]) => {
    if (leadIds.length === 0) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("messages")
      .select("*")
      .in("lead_id", leadIds);
    if (data) {
      setMessages(data as MessageRecord[]);
    }
  }, []);

  const refreshLeads = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("leads")
      .select("*")
      .eq("search_id", search.id)
      .order("created_at", { ascending: true });
    if (data) {
      const typed = data as LeadRecord[];
      setLeads(typed);
      await refreshMessages(typed.map((l) => l.id));
    }
  }, [search.id, refreshMessages]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`search-${search.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "searches",
          filter: `id=eq.${search.id}`,
        },
        async (payload) => {
          const nextSearch = payload.new as SearchRecord;
          setSearch(nextSearch);
          if (nextSearch.status === "succeeded") {
            await refreshLeads();
            router.refresh();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "leads",
          filter: `search_id=eq.${search.id}`,
        },
        (payload) => {
          const newLead = payload.new as LeadRecord;
          setLeads((prev) =>
            prev.some((l) => l.id === newLead.id) ? prev : [...prev, newLead]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [search.id, refreshLeads, router]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/searches/${search.id}/sync`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        status?: SearchStatus;
        resultsCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Erreur lors de la synchronisation.");
        return;
      }

      if (data.status && data.status !== search.status) {
        const supabase = createClient();
        const { data: freshSearch } = await supabase
          .from("searches")
          .select("*")
          .eq("id", search.id)
          .single();
        if (freshSearch) {
          setSearch(freshSearch as SearchRecord);
        }
        await refreshLeads();
        router.refresh();
      }
    } catch {
      setError("Erreur réseau lors de la synchronisation.");
    } finally {
      setSyncing(false);
    }
  }, [search.id, search.status, refreshLeads, router]);

  useEffect(() => {
    if (search.status !== "running" && search.status !== "pending") return;
    const timer = setInterval(() => {
      handleSync();
    }, 6000);
    return () => clearInterval(timer);
  }, [search.status, handleSync]);

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(ids: string[]) {
    setSelectedIds((prev) => {
      const allSelected = ids.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach((id) => next.delete(id));
      } else {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });
  }

  function toggleChannel(channel: MessageChannel) {
    setChannels((prev) =>
      prev.includes(channel)
        ? prev.length > 1
          ? prev.filter((c) => c !== channel)
          : prev
        : [...prev, channel]
    );
  }

  async function handleGenerateBatch() {
    const targetIds = Array.from(selectedIds);
    if (targetIds.length === 0) return;

    setGenerating(true);
    setError(null);
    setGenProgress({ done: 0, total: targetIds.length });

    let completed = 0;
    try {
      for (let i = 0; i < targetIds.length; i += 10) {
        const batch = targetIds.slice(i, i + 10);
        const res = await fetch(`/api/searches/${search.id}/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadIds: batch, channels }),
        });

        const data = (await res.json()) as {
          done?: number;
          failed?: number;
          creditsRemaining?: number;
          error?: string;
        };

        if (!res.ok) {
          setError(data.error || "Erreur lors de la génération IA.");
          break;
        }

        completed += data.done ?? batch.length;
        if (typeof data.creditsRemaining === "number") {
          setCredits(data.creditsRemaining);
        }
        setGenProgress({ done: completed, total: targetIds.length });
        await refreshMessages(leads.map((l) => l.id));
      }
      router.refresh();
    } catch {
      setError("Erreur réseau pendant la génération par lots.");
    } finally {
      setGenerating(false);
    }
  }

  function handleMessageUpdated(updated: MessageRecord) {
    setMessages((prev) =>
      prev.some((m) => m.id === updated.id)
        ? prev.map((m) => (m.id === updated.id ? updated : m))
        : [...prev, updated]
    );
  }

  const badge = STATUS_DISPLAY[search.status];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition-colors hover:text-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Retour aux recherches
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
                {search.query} — {search.location} ({search.country_code})
              </h1>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(search.status === "running" || search.status === "pending") && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSync}
                disabled={syncing}
              >
                <RefreshCw
                  className={
                    syncing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"
                  }
                />
                Synchroniser
              </Button>
            )}

            {leads.length > 0 && (
              <a href={`/api/searches/${search.id}/export`}>
                <Button variant="outline" size="sm">
                  <Download className="h-3.5 w-3.5" /> Exporter CSV
                </Button>
              </a>
            )}
          </div>
        </div>

        {/* Stat pills */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div className="flex items-center gap-2 text-xs">
            <Users className="h-3.5 w-3.5 text-sky-600" />
            <span className="text-slate-500">Leads :</span>
            <strong className="text-slate-900">{leads.length}</strong>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Phone className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-slate-500">Téléphones :</span>
            <strong className="text-slate-900">{stats.withPhone}</strong>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-slate-500">Sans site :</span>
            <strong className="text-slate-900">{stats.withoutWebsite}</strong>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Coins className="h-3.5 w-3.5 text-sky-600" />
            <span className="text-slate-500">Solde :</span>
            <strong className="text-sky-700">{credits} crédits</strong>
          </div>
        </div>
      </div>

      {/* Live running banner */}
      {(search.status === "running" || search.status === "pending") && (
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 to-emerald-50/60 p-4 text-sm text-sky-950">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-sky-600" />
          <div>
            <p className="font-bold">
              Extraction Google Maps en cours sur Apify...
            </p>
            <p className="text-xs text-sky-800">
              Mise à jour automatique en direct via Supabase Realtime et
              synchronisation toutes les 6 secondes.
            </p>
          </div>
        </div>
      )}

      {search.status === "failed" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {search.error ||
            "La recherche a échoué. Les crédits réservés ont été remboursés."}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* AI Batch Generation Toolbar */}
      {leads.length > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Canaux IA :
            </span>
            {(
              [
                { id: "whatsapp", label: "WhatsApp" },
                { id: "sms", label: "SMS (≤ 160 car.)" },
                { id: "facebook", label: "Facebook" },
              ] as const
            ).map((ch) => (
              <label
                key={ch.id}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white"
              >
                <input
                  type="checkbox"
                  checked={channels.includes(ch.id)}
                  onChange={() => toggleChannel(ch.id)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-sky-600"
                />
                {ch.label}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {genProgress && (
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
                <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all"
                    style={{
                      width: `${Math.round(
                        (genProgress.done / Math.max(1, genProgress.total)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <span className="font-mono">
                  {genProgress.done}/{genProgress.total}
                </span>
              </div>
            )}

            <Button
              disabled={selectedIds.size === 0 || generating}
              onClick={handleGenerateBatch}
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Générer les messages ({selectedIds.size})
            </Button>
          </div>
        </div>
      )}

      {/* Leads TanStack Table + Mobile Cards */}
      <LeadsTable
        leads={leadsWithMessages}
        selectedIds={selectedIds}
        onToggleOne={toggleOne}
        onToggleAll={toggleAll}
        onOpenLead={(lead) => setActiveLeadId(lead.id)}
      />

      {/* Lead Drawer */}
      <LeadDrawer
        lead={activeLead}
        onClose={() => setActiveLeadId(null)}
        onMessageUpdated={handleMessageUpdated}
      />
    </div>
  );
}
