import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Layout } from "@/components/layout/Layout";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import Sobe from "./pages/Sobe";
import Recepcioneri from "./pages/Recepcioneri";
import Rezervacije from "./pages/Rezervacije";
import NovaRezervacija from "./pages/NovaRezervacija";
import Profil from "./pages/Profil";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner richColors closeButton />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<Layout><Dashboard /></Layout>} />
              <Route path="/sobe" element={<Layout><Sobe /></Layout>} />
              <Route path="/recepcioneri" element={<Layout><Recepcioneri /></Layout>} />
              <Route path="/rezervacije" element={<Layout><Rezervacije /></Layout>} />
              <Route path="/rezervacije/nova" element={<Layout><NovaRezervacija /></Layout>} />
              <Route path="/profil" element={<Layout><Profil /></Layout>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
