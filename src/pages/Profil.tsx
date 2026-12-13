import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useCurrentUser } from "@/hooks/useAuth";
import { usePromijeniLozinkuRecepcionera } from "@/hooks/useRecepcioneri";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { dajLocale, tDinamicki, useI18n } from "@/i18n";

export default function Profil() {
  const { data: user } = useCurrentUser();
  const { t } = useI18n();
  const { mutate: promijeniLozinku, isPending } = usePromijeniLozinkuRecepcionera();

  const [stara, setStara] = useState("");
  const [nova, setNova] = useState("");
  const [potvrda, setPotvrda] = useState("");

  const onPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (nova.length < 8) return toast.error(t("profil.greske.kratka"));
    if (!/[A-Za-zČĆŠŽĐčćšžđ]/.test(nova) || !/\d/.test(nova)) return toast.error(t("profil.greske.sastav"));
    if (nova !== potvrda) return toast.error(t("profil.greske.podudaranje"));
    if (!user) return toast.error(t("profil.greske.nijePrijavljen"));

    // Dohvati ID iz JWT tokena
    const token = localStorage.getItem("token");
    if (!token) return toast.error(t("profil.greske.nijePrijavljen"));

    let userId: number;
    try {
      const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      userId = parseInt(payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] || payload.sub || "0");
    } catch {
      return toast.error(t("profil.greske.token"));
    }

    if (!userId) return toast.error(t("profil.greske.korisnik"));

    promijeniLozinku(
      {
        idRecepcionera: userId,
        novaLozinka: {
          staraLozinka: stara,
          novaLozinka: nova,
          potvrdaLozinke: potvrda,
        },
      },
      {
        onSuccess: () => {
          setStara("");
          setNova("");
          setPotvrda("");
        },
      }
    );
  };

  if (!user) return null;

  const getInitials = (u: any) => {
    const ime = u.ime || u.Ime || "";
    const prezime = u.prezime || u.Prezime || "";
    if (ime || prezime) return `${ime.charAt(0)}${prezime.charAt(0)}`.toUpperCase();
    const kIme = u.korisnickoIme || u.KorisnickoIme || "?";
    return kIme.substring(0, 2).toUpperCase();
  };
  const initials = getInitials(user);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("profil.naslov")}</h1>
        <p className="text-sm text-muted-foreground">{t("profil.podnaslov")}</p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-gradient-primary text-lg text-gray-400">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-semibold">{user.ime} {user.prezime}</p>
            <p className="text-sm text-muted-foreground">@{user.korisnickoIme} · {tDinamicki(`layout.pozicija.${user.pozicija}`, user.pozicija)}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Info k={t("profil.ime")} v={user.ime} />
          <Info k={t("profil.prezime")} v={user.prezime} />
          <Info k={t("profil.korisnickoIme")} v={user.korisnickoIme} />
          <Info k={t("profil.pozicija")} v={tDinamicki(`layout.pozicija.${user.pozicija}`, user.pozicija)} />
          <Info k={t("profil.tokenIstice")} v={new Date(user.istice).toLocaleString(dajLocale())} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold">{t("profil.promjenaLozinke")}</h2>
        <form onSubmit={onPassword} className="mt-4 space-y-4">
          <div className="space-y-2"><Label>{t("profil.staraLozinka")}</Label><Input type="password" value={stara} onChange={(e) => setStara(e.target.value)} required disabled={isPending} /></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>{t("profil.novaLozinka")}</Label><Input type="password" value={nova} onChange={(e) => setNova(e.target.value)} required disabled={isPending} /></div>
            <div className="space-y-2"><Label>{t("profil.potvrdaLozinke")}</Label><Input type="password" value={potvrda} onChange={(e) => setPotvrda(e.target.value)} required disabled={isPending} /></div>
          </div>
          <p className="text-xs text-muted-foreground">{t("profil.pravilo")}</p>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("profil.sacuvajLozinku")}
          </Button>
        </form>
      </Card>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{k}</p>
      <p className="mt-1 font-medium">{v}</p>
    </div>
  );
}
