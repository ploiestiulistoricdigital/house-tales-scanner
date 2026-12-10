import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/page-head";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => pageHead({ title: "Autentificare administrator" }),
  validateSearch: (s: Record<string, unknown>) => ({
    next: typeof s.next === "string" ? s.next : undefined,
  }),
  component: AuthPage,
});

function safeNext(next: string | undefined): string {
  if (!next) return "/admin";
  if (!next.startsWith("/") || next.startsWith("//")) return "/admin";
  return next;
}

function AuthPage() {
  const { next } = Route.useSearch();
  const target = safeNext(next);
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "forgot">("signin");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (active && !error && data.user) window.location.replace(target);
    });

    return () => {
      active = false;
    };
  }, [target]);


  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + import.meta.env.BASE_URL + "reset-password",
        });
        if (error) throw error;
        setResetSent(true);
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.replace(target);
    } catch (err: any) {
      setError(err.message ?? t("auth.error.generic"));
    } finally {
      setLoading(false);
    }
  }

  const title = mode === "signin" ? t("auth.signin") : t("auth.reset.title");

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="fixed top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-4">
          <img src="/sigla.jpeg" alt="" className="h-8 w-8 rounded-full object-cover" />
          <span className="font-semibold text-lg">{t("auth.admin")}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-semibold mb-2">{title}</h1>
        <p className="text-base text-muted-foreground mb-6 leading-relaxed">
          {mode === "forgot" ? t("auth.reset.desc") : t("auth.help")}
        </p>
        {mode === "forgot" && resetSent ? (
          <p className="text-base text-primary">{t("auth.reset.sent")}</p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <input
              className="w-full rounded-md border px-3 py-3 text-base bg-background"
              type="email"
              required
              placeholder={t("auth.email")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {mode !== "forgot" && (
              <input
                className="w-full rounded-md border px-3 py-3 text-base bg-background"
                type="password"
                required
                minLength={6}
                placeholder={t("auth.password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
            {error && <p className="text-base text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-11 rounded-md bg-primary text-primary-foreground py-3 text-base font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? "…" : mode === "signin" ? t("auth.signin") : t("auth.reset.send")}
            </button>
          </form>
        )}
        {mode === "forgot" ? (
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setResetSent(false);
              setError(null);
            }}
            className="mt-4 w-full min-h-11 text-sm text-muted-foreground hover:text-foreground"
          >
            {t("auth.reset.back")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("forgot");
              setError(null);
            }}
            className="mt-4 w-full min-h-11 text-sm text-muted-foreground hover:text-foreground"
          >
            {t("auth.forgot")}
          </button>
        )}
      </div>
    </div>
  );

}
