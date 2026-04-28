import { NavLink } from "react-router-dom";
import { Calendar, Hotel, LayoutDashboard, PlusCircle, UserCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/rezervacije", label: "Rezervacije", icon: Calendar },
  { to: "/rezervacije/nova", label: "Nova rezervacija", icon: PlusCircle },
  { to: "/sobe", label: "Sobe", icon: Hotel },
  { to: "/recepcioneri", label: "Recepcioneri", icon: Users },
  { to: "/profil", label: "Profil", icon: UserCircle },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-gold text-gold-foreground shadow-sm">
          <Hotel className="h-4 w-4" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-serif-display text-base font-semibold tracking-tight text-sidebar-foreground">ReceptionHub</span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/55">Hospitality Suite</span>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 p-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all",
                isActive
                  ? "bg-sidebar-accent text-gold shadow-inner"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-4 text-[10px] uppercase tracking-[0.16em] text-sidebar-foreground/45">
        <p>v1.0 · ReceptionHub © 2026</p>
      </div>
    </aside>
  );
}
