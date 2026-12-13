import { ReactNode, Suspense, useState } from "react";
import { useI18n } from "@/i18n";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Navigate } from "react-router-dom";
import { useIsAuthenticated } from "@/hooks/useAuth";

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { data: isAuthenticated, isLoading } = useIsAuthenticated();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">{t("opste.ucitavanje")}</div>;
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen w-full bg-gradient-subtle">
      <div className="hidden lg:block">
        <Sidebar />
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <Sidebar onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setOpen(true)} />
        <main className="flex-1 animate-fade-in p-4 lg:p-8"><Suspense fallback={<div className="flex h-64 items-center justify-center text-sm text-muted-foreground">{t("opste.ucitavanje")}</div>}>{children}</Suspense></main>
        <Footer />
      </div>
    </div>
  );
}
