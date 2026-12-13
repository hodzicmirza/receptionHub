import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { Layout } from "@/components/layout/Layout";
import { lazy, Suspense } from "react";
import { I18nProvider, useI18n } from "@/i18n";
import LoginPage from "./pages/LoginPage";
import NotFound from "./pages/NotFound";

// Stranice se učitavaju po potrebi (manji početni bundle, brži login)
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Sobe = lazy(() => import("./pages/Sobe"));
const Recepcioneri = lazy(() => import("./pages/Recepcioneri"));
const Rezervacije = lazy(() => import("./pages/Rezervacije"));
const Gosti = lazy(() => import("./pages/Gosti"));
const NovaRezervacija = lazy(() => import("./pages/NovaRezervacija"));
const Profil = lazy(() => import("./pages/Profil"));
const Postavke = lazy(() => import("./pages/Postavke"));

const Ucitavanje = () => {
  const { t } = useI18n();
  return <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">{t("opste.ucitavanje")}</div>;
};
import { getStoredUser } from "@/services/authService";
import { Navigate } from "react-router-dom";

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const user = getStoredUser();
  if (user?.pozicija !== "Admin") {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <I18nProvider>
    <ThemeProvider>
      <NotificationProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner richColors closeButton />
          <BrowserRouter>
            <Suspense fallback={<Ucitavanje />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<Layout><Dashboard /></Layout>} />
              <Route path="/sobe" element={<Layout><Sobe /></Layout>} />
              <Route path="/recepcioneri" element={<AdminRoute><Layout><Recepcioneri /></Layout></AdminRoute>} />
              <Route path="/rezervacije" element={<Layout><Rezervacije /></Layout>} />
              <Route path="/gosti" element={<Layout><Gosti /></Layout>} />
              <Route path="/rezervacije/nova" element={<Layout><NovaRezervacija /></Layout>} />
              <Route path="/profil" element={<Layout><Profil /></Layout>} />
              <Route path="/postavke" element={<AdminRoute><Layout><Postavke /></Layout></AdminRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </NotificationProvider>
    </ThemeProvider>
    </I18nProvider>
  </QueryClientProvider>
);

export default App;
