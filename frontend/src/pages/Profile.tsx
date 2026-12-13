import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useCurrentUser } from "@/hooks/useAuth";
import { useChangeReceptionistPassword } from "@/hooks/useReceptionists";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { getLocale, tDynamic, useI18n } from "@/i18n";

export default function Profile() {
  const { data: user } = useCurrentUser();
  const { t } = useI18n();
  const { mutate: changePassword, isPending } = useChangeReceptionistPassword();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const onPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return toast.error(t("profile.errors.tooShort"));
    if (!/[A-Za-zČĆŠŽĐčćšžđ]/.test(newPassword) || !/\d/.test(newPassword)) return toast.error(t("profile.errors.composition"));
    if (newPassword !== confirm) return toast.error(t("profile.errors.mismatch"));
    if (!user) return toast.error(t("profile.errors.notSignedIn"));

    // Get the user ID from the JWT
    const token = localStorage.getItem("token");
    if (!token) return toast.error(t("profile.errors.notSignedIn"));

    let userId: number;
    try {
      const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      userId = parseInt(payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] || payload.sub || "0");
    } catch {
      return toast.error(t("profile.errors.token"));
    }

    if (!userId) return toast.error(t("profile.errors.user"));

    changePassword(
      {
        receptionistId: userId,
        newPassword: {
          currentPassword: oldPassword,
          newPassword: newPassword,
          confirmPassword: confirm,
        },
      },
      {
        onSuccess: () => {
          setOldPassword("");
          setNewPassword("");
          setConfirm("");
        },
      }
    );
  };

  if (!user) return null;

  const getInitials = (u: any) => {
    const firstName = u.firstName || u.FirstName || "";
    const lastName = u.lastName || u.LastName || "";
    if (firstName || lastName) return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    const uname = u.username || u.Username || "?";
    return uname.substring(0, 2).toUpperCase();
  };
  const initials = getInitials(user);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("profile.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("profile.subtitle")}</p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-gradient-primary text-lg text-gray-400">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-semibold">{user.firstName} {user.lastName}</p>
            <p className="text-sm text-muted-foreground">@{user.username} · {tDynamic(`layout.role.${user.role}`, user.role)}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Info k={t("profile.firstName")} v={user.firstName} />
          <Info k={t("profile.lastName")} v={user.lastName} />
          <Info k={t("profile.username")} v={user.username} />
          <Info k={t("profile.role")} v={tDynamic(`layout.role.${user.role}`, user.role)} />
          <Info k={t("profile.tokenExpiresAt")} v={new Date(user.expiresAt).toLocaleString(getLocale())} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold">{t("profile.changePassword")}</h2>
        <form onSubmit={onPassword} className="mt-4 space-y-4">
          <div className="space-y-2"><Label>{t("profile.currentPassword")}</Label><Input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required disabled={isPending} /></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>{t("profile.newPassword")}</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required disabled={isPending} /></div>
            <div className="space-y-2"><Label>{t("profile.confirmPassword")}</Label><Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required disabled={isPending} /></div>
          </div>
          <p className="text-xs text-muted-foreground">{t("profile.rule")}</p>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("profile.savePassword")}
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
