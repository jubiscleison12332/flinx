import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { AlertCircle, CreditCard } from "lucide-react";
import { toast } from "sonner";

interface SubscriptionStatus {
  subscribed: boolean;
  status?: string;
  trialEnd?: string;
  currentPeriodEnd?: string;
}

export const SubscriptionGuard = ({ children }: { children: React.ReactNode }) => {
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const checkSubscription = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase.functions.invoke("check-subscription", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error("Error checking subscription:", error);
        toast.error("Erro ao verificar assinatura");
        return;
      }

      setSubscriptionStatus(data);
      setLoading(false);
    } catch (error) {
      console.error("Error:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSubscription();
    
    // Refresh every minute
    const interval = setInterval(checkSubscription, 60000);
    
    return () => clearInterval(interval);
  }, []);

  const handleActivatePlan = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data, error } = await supabase.functions.invoke("create-checkout", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error("Error creating checkout:", error);
        toast.error("Erro ao criar checkout");
        return;
      }

      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Erro ao processar pagamento");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">A verificar assinatura...</p>
        </div>
      </div>
    );
  }

  // Allow access if subscribed or in trial
  if (subscriptionStatus?.subscribed || subscriptionStatus?.status === "trialing" || subscriptionStatus?.status === "trial") {
    return <>{children}</>;
  }

  // Block access if subscription expired or past due
  if (subscriptionStatus?.status === "past_due" || 
      subscriptionStatus?.status === "expired" || 
      subscriptionStatus?.status === "canceled" ||
      subscriptionStatus?.status === "cancelado") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6 text-destructive" />
            </div>
            <CardTitle>Assinatura Necessária</CardTitle>
            <CardDescription>
              {subscriptionStatus?.status === "past_due" 
                ? "O seu pagamento falhou. Por favor, atualize o método de pagamento."
                : "O seu período gratuito terminou. Assine o Flinx para continuar a usar."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-primary/5 p-4 rounded-lg text-center">
              <div className="text-3xl font-bold text-primary">€9,99</div>
              <div className="text-sm text-muted-foreground">por mês</div>
            </div>
            
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2">
                <span className="text-primary">✓</span>
                Agendamentos ilimitados
              </p>
              <p className="flex items-center gap-2">
                <span className="text-primary">✓</span>
                Gestão de clientes
              </p>
              <p className="flex items-center gap-2">
                <span className="text-primary">✓</span>
                Link público de reservas
              </p>
              <p className="flex items-center gap-2">
                <span className="text-primary">✓</span>
                Relatórios completos
              </p>
            </div>

            <Button 
              onClick={handleActivatePlan} 
              className="w-full"
              size="lg"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Ativar Plano
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Pagamentos seguros processados via Stripe
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default: allow access
  return <>{children}</>;
};
