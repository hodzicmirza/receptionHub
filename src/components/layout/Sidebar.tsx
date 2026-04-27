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
    <aside className="flex h-full w-64 flex-col border-r bg-sidebar">
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-primary text-primary-foreground">
          <Hotel className="h-4 w-4" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold">Aurora Hotel</span>
          <span className="text-[11px] text-muted-foreground">Management</span>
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
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-4 text-[11px] text-muted-foreground">
        <p>v1.0 · © 2025 Aurora Hotel</p>
      </div>
    </aside>
  );
}
