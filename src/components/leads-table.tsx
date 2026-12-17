"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  ExternalLink,
  Globe,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Share2,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LeadWithMessages } from "@/types/database";

export type LeadFilterKey =
  | "all"
  | "has_phone"
  | "no_website"
  | "low_rating"
  | "has_facebook"
  | "has_messages";

interface LeadsTableProps {
  leads: LeadWithMessages[];
  selectedIds: Set<string>;
  onToggleOne: (id: string) => void;
  onToggleAll: (ids: string[]) => void;
  onOpenLead: (lead: LeadWithMessages) => void;
}

const FILTER_CHIPS: Array<{ key: LeadFilterKey; label: string }> = [
  { key: "all", label: "Tous" },
  { key: "has_phone", label: "A un téléphone" },
  { key: "no_website", label: "Sans site web" },
  { key: "low_rating", label: "Note < 4" },
  { key: "has_facebook", label: "Avec Facebook" },
  { key: "has_messages", label: "Messages générés" },
];

export function LeadsTable({
  leads,
  selectedIds,
  onToggleOne,
  onToggleAll,
  onOpenLead,
}: LeadsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<LeadFilterKey>("all");

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leads.filter((lead) => {
      if (activeFilter === "has_phone" && !lead.phone_e164 && !lead.phone_raw) {
        return false;
      }
      if (activeFilter === "no_website" && lead.website) {
        return false;
      }
      if (
        activeFilter === "low_rating" &&
        (lead.rating === null || lead.rating >= 4)
      ) {
        return false;
      }
      if (activeFilter === "has_facebook" && !lead.facebook_url) {
        return false;
      }
      if (
        activeFilter === "has_messages" &&
        Object.keys(lead.messages).length === 0
      ) {
        return false;
      }

      if (!q) return true;
      return [lead.name, lead.category, lead.city, lead.phone_e164, lead.email]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [leads, searchTerm, activeFilter]);

  const filteredIds = useMemo(
    () => filteredLeads.map((l) => l.id),
    [filteredLeads]
  );

  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.has(id));

  const columns = useMemo<ColumnDef<LeadWithMessages>[]>(
    () => [
      {
        id: "select",
        header: () => (
          <input
            type="checkbox"
            aria-label="Tout sélectionner"
            checked={allFilteredSelected}
            onChange={() => onToggleAll(filteredIds)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Sélectionner ${row.original.name}`}
            checked={selectedIds.has(row.original.id)}
            onChange={() => onToggleOne(row.original.id)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
        ),
      },
      {
        accessorKey: "name",
        header: "Entreprise",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onOpenLead(row.original)}
            className="text-left group"
          >
            <p className="font-bold text-slate-900 transition-colors group-hover:text-sky-600">
              {row.original.name}
            </p>
            <p className="text-xs text-slate-400">
              {row.original.category || "—"}
            </p>
          </button>
        ),
      },
      {
        id: "phone",
        header: "Téléphone",
        cell: ({ row }) => {
          const phone = row.original.phone_e164 || row.original.phone_raw;
          return phone ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 font-mono text-xs font-medium text-slate-700">
              <Phone className="h-3 w-3 text-emerald-500" />
              {phone}
            </span>
          ) : (
            <span className="text-xs text-slate-300">—</span>
          );
        },
      },
      {
        id: "contacts",
        header: "Web & Réseaux",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {row.original.website ? (
              <a
                href={row.original.website}
                target="_blank"
                rel="noopener noreferrer"
                title={row.original.website}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-sky-600"
              >
                <Globe className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Badge variant="warning" className="text-[10px]">
                Sans site
              </Badge>
            )}

            {row.original.email && (
              <a
                href={`mailto:${row.original.email}`}
                title={row.original.email}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-sky-600"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
            )}

            {row.original.facebook_url && (
              <a
                href={row.original.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                title="Page Facebook"
                className="rounded-lg border border-slate-200 p-1.5 text-indigo-600 transition-colors hover:bg-indigo-50"
              >
                <Share2 className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ),
      },
      {
        id: "rating",
        header: "Note",
        cell: ({ row }) =>
          row.original.rating !== null ? (
            <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{row.original.rating}</span>
              <span className="font-normal text-slate-400">
                ({row.original.reviews_count ?? 0})
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-300">—</span>
          ),
      },
      {
        id: "messages",
        header: "Messages IA",
        cell: ({ row }) => {
          const msgs = Object.values(row.original.messages).filter(Boolean);
          if (msgs.length === 0) {
            return <Badge variant="secondary">À générer</Badge>;
          }
          const hasSent = msgs.some((m) => m?.status === "sent");
          return (
            <Badge variant={hasSent ? "success" : "default"}>
              {hasSent ? "Envoyé" : `${msgs.length} canal(aux)`}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenLead(row.original)}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Messages
            </Button>
            {row.original.maps_url && (
              <a
                href={row.original.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Ouvrir Google Maps"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ),
      },
    ],
    [
      allFilteredSelected,
      filteredIds,
      selectedIds,
      onToggleAll,
      onToggleOne,
      onOpenLead,
    ]
  );

  const table = useReactTable({
    data: filteredLeads,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-4">
      {/* Search & Filter Chips */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Filtrer par nom, ville, téléphone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setActiveFilter(chip.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-all",
                activeFilter === chip.key
                  ? "border-slate-950 bg-slate-950 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards View (Thumb-friendly on phones) */}
      <div className="space-y-3 md:hidden">
        <div className="flex items-center justify-between px-1 text-xs font-medium text-slate-500">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={() => onToggleAll(filteredIds)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600"
            />
            Tout sélectionner ({filteredLeads.length})
          </label>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            Aucun lead ne correspond aux filtres actuels.
          </div>
        ) : (
          filteredLeads.map((lead) => {
            const phone = lead.phone_e164 || lead.phone_raw;
            const msgs = Object.values(lead.messages).filter(Boolean);
            const hasSent = msgs.some((m) => m?.status === "sent");
            return (
              <div
                key={lead.id}
                className={cn(
                  "rounded-2xl border bg-white p-4 shadow-xs transition-all",
                  selectedIds.has(lead.id)
                    ? "border-sky-400 ring-1 ring-sky-200"
                    : "border-slate-200/80"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(lead.id)}
                      onChange={() => onToggleOne(lead.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600"
                    />
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenLead(lead)}
                        className="text-left font-bold text-slate-950 hover:text-sky-600"
                      >
                        {lead.name}
                      </button>
                      <p className="text-xs text-slate-400">
                        {lead.category || "Entreprise"}
                      </p>
                    </div>
                  </div>
                  {msgs.length === 0 ? (
                    <Badge variant="secondary">À générer</Badge>
                  ) : (
                    <Badge variant={hasSent ? "success" : "default"}>
                      {hasSent ? "Envoyé" : `${msgs.length} msg`}
                    </Badge>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {phone && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 font-mono text-slate-700">
                      <Phone className="h-3 w-3 text-emerald-500" />
                      {phone}
                    </span>
                  )}
                  {!lead.website && <Badge variant="warning">Sans site</Badge>}
                  {lead.rating !== null && (
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {lead.rating}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => onOpenLead(lead)}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ouvrir &amp; Contacter
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop TanStack Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3.5">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-slate-100">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    Aucun lead ne correspond aux filtres actuels.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "transition-colors hover:bg-sky-50/35",
                      selectedIds.has(row.original.id) && "bg-sky-50/50"
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3.5 align-middle">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
