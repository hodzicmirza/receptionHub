import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export default function Profil() {
  const { user } = useAuth();
  const [stara, setStara] = useState("");
  const [nova, setNova] = useState("");
  const [potvrda, setPotvrda] = useState("");

  const onPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (nova.length < 6) return toast.error("Nova lozinka mora imati minimum 6 znakova");
    if (nova !== potvrda) return toast.error("Lozinke se ne podudaraju");
    toast.success("Lozinka uspješno promijenjena");
    setStara(""); setNova(""); setPotvrda("");
  };

  if (!user) return null;
  const initials = `${user.ime[0]}${user.prezime[0]}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profil</h1>
        <p className="text-sm text-muted-foreground">Vaše informacije i sigurnost računa</p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-gradient-primary text-lg text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-semibold">{user.ime} {user.prezime}</p>
            <p className="text-sm text-muted-foreground">@{user.korisnickoIme} · {user.pozicija}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Info k="Ime" v={user.ime} />
          <Info k="Prezime" v={user.prezime} />
          <Info k="Korisničko ime" v={user.korisnickoIme} />
          <Info k="Pozicija" v={user.pozicija} />
          <Info k="Token tip" v={user.tip} />
          <Info k="Ističe" v={new Date(user.istice).toLocaleString()} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold">Promjena lozinke</h2>
        <form onSubmit={onPassword} className="mt-4 space-y-4">
          <div className="space-y-2"><Label>Stara lozinka</Label><Input type="password" value={stara} onChange={(e) => setStara(e.target.value)} required /></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>Nova lozinka</Label><Input type="password" value={nova} onChange={(e) => setNova(e.target.value)} required /></div>
            <div className="space-y-2"><Label>Potvrda lozinke</Label><Input type="password" value={potvrda} onChange={(e) => setPotvrda(e.target.value)} required /></div>
          </div>
          <Button type="submit">Sačuvaj lozinku</Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold">Nedavne aktivnosti</h2>
        <ul className="mt-4 space-y-3 text-sm">
          <li className="flex justify-between border-b pb-2"><span>Prijava na sistem</span><span className="text-muted-foreground">upravo sada</span></li>
          <li className="flex justify-between border-b pb-2"><span>Kreirana rezervacija</span><span className="text-muted-foreground">prije 2 sata</span></li>
          <li className="flex justify-between"><span>Ažuriran status sobe</span><span className="text-muted-foreground">jučer</span></li>
        </ul>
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
