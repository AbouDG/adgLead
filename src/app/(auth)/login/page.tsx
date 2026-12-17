"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const authError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [loadingMagic, setLoadingMagic] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    authError === "auth_callback_failed"
      ? "La connexion a expiré ou a été annulée. Réessayez."
      : null
  );

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoadingMagic(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (signInError) {
        setError(signInError.message);
      } else {
        setSent(true);
      }
    } catch {
      setError("Impossible d'envoyer le lien de connexion.");
    } finally {
      setLoadingMagic(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setLoadingGoogle(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setLoadingGoogle(false);
      }
    } catch {
      setError("Impossible de lancer la connexion Google.");
      setLoadingGoogle(false);
    }
  }

  return (
    <div className="hero-aura flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/90 shadow-soft backdrop-blur-xl lg:grid-cols-12">
        {/* Left: Auth Form */}
        <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <BrandLogo />
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-950"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Retour
              </Link>
            </div>

            <div className="mt-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                20 crédits offerts à la création du compte
              </span>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Bienvenue sur adgLead
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Connectez-vous en un clic pour lancer vos campagnes Google Maps
                et générer vos messages IA.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {sent ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center animate-fade-up">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                  <h2 className="mt-3 text-base font-bold text-slate-900">
                    Lien magique envoyé !
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Consultez votre boîte <strong>{email}</strong> et cliquez sur
                    le lien pour accéder directement à votre espace.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-4 text-xs font-semibold text-sky-600 hover:underline"
                  >
                    Utiliser une autre adresse
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-6">
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      className="w-full"
                      onClick={handleGoogleLogin}
                      disabled={loadingGoogle || loadingMagic}
                    >
                      {loadingGoogle ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                      )}
                      Continuer avec Google
                    </Button>
                  </div>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
                      <span className="bg-white px-3 text-slate-400">
                        ou par email
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleMagicLink} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Adresse email professionnelle</Label>
                      <Input
                        id="email"
                        type="email"
                        required
                        placeholder="vous@entreprise.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loadingMagic}
                      />
                    </div>
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full"
                      disabled={loadingMagic || loadingGoogle}
                    >
                      {loadingMagic ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                      Recevoir un lien magique
                    </Button>
                  </form>
                </>
              )}
            </div>
          </div>

          <p className="mt-8 text-[11px] text-slate-400">
            Données publiques B2B uniquement · Suppression des campagnes en un
            clic.
          </p>
        </div>

        {/* Right: Visual Showcase Panel */}
        <div className="hero-aura relative hidden flex-col justify-between border-l border-slate-200/70 p-10 lg:col-span-6 lg:flex">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-sky-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5" /> Prospection B2B Afrique
            </span>
            <span className="font-mono text-xs text-slate-500">v2.0</span>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-soft backdrop-blur">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5" /> Exemple généré ·
                  Dakar
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  +221 77 092 41 46
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                &ldquo;Bonjour L&apos;avenue boulangerie 👋 Votre adresse à
                Dakar affiche 4,4/5 d&apos;avis positifs. Comme vous n&apos;avez
                pas encore de site web, nous créons votre vitrine avec prise de
                commande WhatsApp en 7 jours.&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Pays couverts", val: "20+" },
                { label: "Format télécoms", val: "E.164" },
                { label: "Crédits offerts", val: "20" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/70 bg-white/85 p-3.5 text-center backdrop-blur"
                >
                  <p className="text-lg font-extrabold text-slate-950">
                    {stat.val}
                  </p>
                  <p className="text-[11px] text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Wave · Orange Money · Free Money · Export CSV Excel UTF-8
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
