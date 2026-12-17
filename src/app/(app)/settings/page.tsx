import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings-form";
import type { Profile } from "@/types/database";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .single();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">
          Paramètres du profil
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configurez votre identité commerciale pour la génération de messages
          IA.
        </p>
      </div>

      {profile && <SettingsForm profile={profile as Profile} />}
    </div>
  );
}
