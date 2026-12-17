import { createClient } from "@/lib/supabase/server";
import { SearchForm } from "@/components/search-form";
import type { LanguageCode } from "@/types/database";

export default async function NewSearchPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("credits, default_language")
    .eq("id", user!.id)
    .maybeSingle();

  return (
    <div className="py-2">
      <SearchForm
        credits={profile?.credits ?? 0}
        defaultLanguage={(profile?.default_language as LanguageCode) || "fr"}
      />
    </div>
  );
}
