import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { isTokenValid } from "@/services/authService";
import { Hotel, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useLogin } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { BiracJezika } from "@/components/shared/BiracJezika";

export default function LoginPage() {
  const { mutate: login, isPending } = useLogin();
  const navigate = useNavigate();
  const { t } = useI18n();

  const [searchParams] = useSearchParams();
  const [korisnickoIme, setKorisnickoIme] = useState("");
  const [lozinka, setLozinka] = useState("");
  const [error, setError] = useState<string | null>(
    searchParams.get("istekla") ? t("login.sesijaIstekla") : null
  );

  // Već prijavljen korisnik nema šta tražiti na login stranici
  if (isTokenValid()) return <Navigate to="/" replace />;


  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);

    if (!korisnickoIme.trim() || !lozinka.trim()) {
      setError(t("login.unesitePodatke"));
      return;
    }
    login(
      { KorisnickoIme: korisnickoIme.trim(), Lozinka: lozinka },
      {
        onSuccess: () => {
          toast.success(t("login.dobrodosli"));
          navigate("/", { replace: true });
        },
        onError: (err) => {
          setError(err.message);
          toast.error(err.message);
        },
      }
    );
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-subtle px-4">
      <BiracJezika className="absolute right-4 top-4" />
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary shadow-elegant ring-1 ring-gold/30">
            <Hotel className="h-7 w-7 text-gold" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">ReceptionHub</h1>
          <p className="mt-2 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
            {t("login.podnaslov")}
          </p>
        </div>

        <Card className="p-6 shadow-soft">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">{t("login.korisnickoIme")}</Label>
              <Input
                id="username"
                value={korisnickoIme}
                onChange={(e) => setKorisnickoIme(e.target.value)}
                autoFocus
                autoComplete="username"
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("login.lozinka")}</Label>
              </div>
              <Input
                id="password"
                type="password"
                value={lozinka}
                onChange={(e) => setLozinka(e.target.value)}
                autoComplete="current-password"
                disabled={isPending}
              />
            </div>

            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("login.prijaviSe")}
            </Button>
          </form>

        </Card>
      </div>
    </div>
  );
}
