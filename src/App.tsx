import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Appointments from "./pages/Appointments";
import NewAppointment from "./pages/NewAppointment";
import Professionals from "./pages/Professionals";
import Services from "./pages/Services";
import Clients from "./pages/Clients";
import ClientDetails from "./pages/ClientDetails";
import Profile from "./pages/Profile";
import ScheduleSettings from "./pages/ScheduleSettings";
import Reports from "./pages/Reports";
import PublicBooking from "./pages/PublicBooking";
import Notifications from "./pages/Notifications";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/agendar/:slug" element={<PublicBooking />} />
          <Route path="/dashboard" element={<SubscriptionGuard><Dashboard /></SubscriptionGuard>} />
          <Route path="/appointments" element={<SubscriptionGuard><Appointments /></SubscriptionGuard>} />
          <Route path="/appointments/new" element={<SubscriptionGuard><NewAppointment /></SubscriptionGuard>} />
          <Route path="/professionals" element={<SubscriptionGuard><Professionals /></SubscriptionGuard>} />
          <Route path="/services" element={<SubscriptionGuard><Services /></SubscriptionGuard>} />
          <Route path="/clients" element={<SubscriptionGuard><Clients /></SubscriptionGuard>} />
          <Route path="/clients/:id" element={<SubscriptionGuard><ClientDetails /></SubscriptionGuard>} />
          <Route path="/profile" element={<SubscriptionGuard><Profile /></SubscriptionGuard>} />
          <Route path="/settings/schedule" element={<SubscriptionGuard><ScheduleSettings /></SubscriptionGuard>} />
          <Route path="/reports" element={<SubscriptionGuard><Reports /></SubscriptionGuard>} />
          <Route path="/notifications" element={<SubscriptionGuard><Notifications /></SubscriptionGuard>} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
