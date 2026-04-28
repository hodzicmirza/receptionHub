import { useState } from "react";
import { Hotel, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { resolvedTheme, toggle } = useTheme();
  const [korisnickoIme, setKorisnickoIme] = useState("admin");
  const [lozinka, setLozinka] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!korisnickoIme.trim() || !lozinka.trim()) {
      setError("Unesite korisničko ime i lozinku");
      return;
    }
    setLoading(true);
    try {
      await login({ korisnickoIme: korisnickoIme.trim(), lozinka });
      toast.success("Dobrodošli nazad!");
      navigate("/");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Prijava nije uspjela";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-subtle px-4">
      <Button variant="ghost" size="icon" onClick={toggle} className="absolute right-4 top-4">
        {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>

      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary shadow-elegant ring-1 ring-gold/30">
            <Hotel className="h-7 w-7 text-gold" />
          </div>
          <h1 className="font-serif-display text-3xl font-semibold tracking-tight">ReceptionHub</h1>
          <p className="mt-2 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">Hospitality Management Suite</p>
        </div>

        <Card className="p-6 shadow-soft">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Korisničko ime</Label>
              <Input id="username" value={korisnickoIme} onChange={(e) => setKorisnickoIme(e.target.value)} autoFocus autoComplete="username" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Lozinka</Label>
                <button type="button" onClick={() => console.log("Zaboravljena lozinka")} className="text-xs text-primary hover:underline">
                  Zaboravljena lozinka?
                </button>
              </div>
              <Input id="password" type="password" value={lozinka} onChange={(e) => setLozinka(e.target.value)} autoComplete="current-password" />
            </div>
            {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Prijavi se
            </Button>
          </form>
          <p className="mt-4 border-t pt-4 text-center text-xs text-muted-foreground">
            Demo: <span className="font-medium text-foreground">admin / admin123</span>
          </p>
        </Card>
      </div>
    </div>
  );
}
