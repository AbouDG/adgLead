import { CheckCircle2, Coins, History, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CreditsPacks } from "@/components/credits-packs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateFr } from "@/lib/utils";
import type { CreditTransactionRecord, CreditTransactionType } from "@/types/database";

const TX_LABELS: Record<CreditTransactionType, string> = {
  bonus: "Bonus de bienvenue",
  purchase: "Achat de pack",
  scrape_reserve: "Réservation scraping",
  scrape_refund: "Remboursement surplus",
  generation: "Génération IA",
};

export default async function CreditsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: transactions }] = await Promise.all([
    supabase
      .from("profiles")
      .select("credits")
      .eq("id", user!.id)
      .maybeSingle(),
    supabase
      .from("credit_transactions")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const txList = (transactions ?? []) as CreditTransactionRecord[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Crédits &amp; Paiement Mobile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Rechargez via Wave, Orange Money, Free Money ou carte bancaire avec
            PayDunya.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-900">
          <Coins className="h-4 w-4 text-sky-600" />
          Solde actuel : {profile?.credits ?? 0} crédits
        </div>
      </div>

      {searchParams.status === "success" && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          Paiement confirmé ! Vos crédits sont ajoutés dès réception de la
          notification PayDunya (actualisez si besoin dans quelques secondes).
        </div>
      )}

      {searchParams.status === "cancelled" && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
          <XCircle className="h-5 w-5 shrink-0 text-amber-600" />
          Le paiement a été annulé. Aucun montant n&apos;a été débité.
        </div>
      )}

      <CreditsPacks />

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <History className="h-4 w-4 text-slate-500" />
          <CardTitle className="text-base">
            Historique des mouvements de crédits
          </CardTitle>
        </CardHeader>
        <CardContent>
          {txList.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucune transaction enregistrée.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                    <th className="pb-2.5 font-medium">Type</th>
                    <th className="pb-2.5 font-medium">Référence</th>
                    <th className="pb-2.5 font-medium">Date</th>
                    <th className="pb-2.5 text-right font-medium">Crédits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {txList.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 font-medium text-slate-800">
                        {TX_LABELS[tx.type] ?? tx.type}
                      </td>
                      <td className="py-3 font-mono text-xs text-slate-400">
                        {tx.reference || "—"}
                      </td>
                      <td className="py-3 text-xs text-slate-500">
                        {formatDateFr(tx.created_at)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge
                          variant={tx.amount >= 0 ? "success" : "secondary"}
                        >
                          {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
