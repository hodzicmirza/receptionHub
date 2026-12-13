import { Menu, LogOut, User, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/contexts/NotificationContext";
import { BiracJezika } from "@/components/shared/BiracJezika";
import { formatVrijeme, tDinamicki, useI18n } from "@/i18n";

export function Header({ onMenu }: { onMenu: () => void }) {
  const { data: user } = useCurrentUser();
  const { mutate: logout } = useLogout();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications();

  const dobijInicijale = (u: any) => {
    if (!u) return "??";
    const ime = u.ime || u.Ime || "";
    const prezime = u.prezime || u.Prezime || "";
    
    if (ime || prezime) {
      return `${ime.charAt(0)}${prezime.charAt(0)}`.toUpperCase();
    }
    
    const kIme = u.korisnickoIme || u.KorisnickoIme || "?";
    return kIme.substring(0, 2).toUpperCase();
  };

  const initials = dobijInicijale(user);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu}>
        <Menu className="h-5 w-5" />
      </Button>
      <div className="flex-1" />
      <BiracJezika />
      
      {/* Notifications Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground px-1">
                {unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 p-0">
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <span className="text-sm font-semibold">{t("layout.notifikacije")}</span>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                className="h-auto p-0 text-xs text-gold hover:text-gold/80 hover:bg-transparent"
                onClick={markAllAsRead}
              >
                {t("layout.oznaciSvePorocitano")}
              </Button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground">{t("layout.nemaNotifikacija")}</div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.read) markAsRead(n.id);
                    if (n.povezaniTip === "Soba" && n.povezaniId) {
                      navigate(`/sobe?otvoriSobu=${n.povezaniId}`);
                    }
                  }}
                  className={`flex flex-col gap-1 border-b px-4 py-3 text-xs last:border-0 hover:bg-accent/40 ${n.povezaniId ? 'cursor-pointer' : ''} ${
                    !n.read ? "bg-primary/5 font-medium" : "text-muted-foreground"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`font-semibold ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>
                      {n.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {formatVrijeme(n.time)}
                    </span>
                  </div>
                  <p className="leading-normal">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="gap-2 pl-2 pr-3">
            <Avatar className="h-8 w-8 ring-1 ring-gold/40">
              <AvatarFallback className="bg-gradient-primary text-xs font-semibold text-gold">{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-sm font-medium">{user?.ime} {user?.prezime}</p>
              <p className="text-[11px] text-muted-foreground">{tDinamicki(`layout.pozicija.${user?.pozicija}`, user?.pozicija ?? "")}</p>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>{t("layout.mojRacun")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/profil")}>
            <User className="mr-2 h-4 w-4" /> {t("layout.nav.profil")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout(undefined, { onSettled: () => navigate("/login", { replace: true }) })} className="text-destructive">
            <LogOut className="mr-2 h-4 w-4" /> {t("layout.odjava")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
