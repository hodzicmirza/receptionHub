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

// Pages load on demand (smaller initial bundle, faster login)
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Rooms = lazy(() => import("./pages/Rooms"));
const Receptionists = lazy(() => import("./pages/Receptionists"));
const Reservations = lazy(() => import("./pages/Reservations"));
const Guests = lazy(() => import("./pages/Guests"));
const NewReservation = lazy(() => import("./pages/NewReservation"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const DocumentCapture = lazy(() => import("./pages/DocumentCapture"));

const Loading = () => {
  const { t } = useI18n();
  return <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">{t("common.loading")}</div>;
};
import { getStoredUser } from "@/services/authService";
import { Navigate } from "react-router-dom";

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const user = getStoredUser();
  if (user?.role !== "Admin") {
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
            <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              {/* Public page opened on a phone from the QR code (no sign-in) */}
              <Route path="/capture/:token" element={<DocumentCapture />} />
              <Route path="/" element={<Layout><Dashboard /></Layout>} />
              <Route path="/rooms" element={<Layout><Rooms /></Layout>} />
              <Route path="/staff" element={<AdminRoute><Layout><Receptionists /></Layout></AdminRoute>} />
              <Route path="/reservations" element={<Layout><Reservations /></Layout>} />
              <Route path="/guests" element={<Layout><Guests /></Layout>} />
              <Route path="/reservations/new" element={<Layout><NewReservation /></Layout>} />
              <Route path="/profile" element={<Layout><Profile /></Layout>} />
              <Route path="/settings" element={<AdminRoute><Layout><Settings /></Layout></AdminRoute>} />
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
