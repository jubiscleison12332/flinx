import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Loader2, Check, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SubscriptionStatus {
  subscribed: boolean;
  status?: string;
  trialEnd?: string;
  currentPeriodEnd?: string;
}

type PlanType = "monthly" | "annual";

export const SubscriptionSection = () => {
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const checkSubscription = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) return;

      const { data, error } = await supabase.functions.invoke("check-subscription", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error("Error checking subscription:", error);
        return;
      }

      setSubscriptionStatus(data);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSubscription();
  }, []);

  const handleManageSubscription = async () => {
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) return;

      const { data, error } = await supabase.functions.invoke("customer-portal", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error("Error opening portal:", error);
        toast.error("Erro ao abrir portal de gestão");
        return;
      }

      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Erro ao processar pedido");
    } finally {
      setActionLoading(false);
    }
  };

  const handleActivateSubscription = async (planType: PlanType) => {
    setActionLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("Por favor, faça login novamente.");
        return;
      }

      const { data, error } = await supabase.functions.invoke("create-checkout", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: {
          planType,
        },
      });

      if (error) {
        console.error("Error creating checkout:", error);
        toast.error("Erro ao criar checkout");
        return;
      }

      if (data?.url) {
        window.open(data.url, "_blank");
        toast.success("Abrindo página de pagamento...");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Erro ao processar pagamento");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "trialing" || status === "trial") {
      return <Badge variant="secondary">Período Gratuito</Badge>;
    }
    if (status === "active" || status === "ativo") {
      return <Badge className="bg-green-500/10 text-green-600">Ativo</Badge>;
    }
    if (status === "past_due") {
      return <Badge variant="destructive">Pagamento Pendente</Badge>;
    }
    return <Badge variant="outline">Inativo</Badge>;
  };

  const getDaysRemaining = (trialEnd: string) => {
    const end = new Date(trialEnd);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle>Plano e Assinatura</CardTitle>
        <CardDescription>
          Escolha o plano ideal para o seu negócio
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {subscriptionStatus?.subscribed ? (
              // Active subscription view
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Plano Atual</p>
                    <p className="text-2xl font-bold">Flinx Premium</p>
                  </div>
                  {getStatusBadge(subscriptionStatus.status || "")}
                </div>

                <div className="grid gap-4">
                  {subscriptionStatus.currentPeriodEnd && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Renovação</p>
                      <p className="text-lg font-semibold">
                        {new Date(subscriptionStatus.currentPeriodEnd).toLocaleDateString("pt-PT")}
                      </p>
                    </div>
                  )}

                  {subscriptionStatus.trialEnd && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Período de Teste</p>
                      <p className="text-lg font-semibold">
                        {getDaysRemaining(subscriptionStatus.trialEnd)} dias restantes
                      </p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleManageSubscription}
                  disabled={actionLoading}
                  className="w-full"
                  variant="outline"
                >
                  {actionLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Carregando...
                    </>
                  ) : (
                    "Gerenciar Assinatura"
                  )}
                </Button>
              </div>
            ) : (
              // Plan selection view
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Monthly Plan */}
                  <Card className="border-2 border-primary/20 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-bl-lg">
                      Popular
                    </div>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-primary" />
                        Plano Mensal
                      </CardTitle>
                      <div className="pt-2">
                        <span className="text-3xl font-bold">€9,99</span>
                        <span className="text-muted-foreground">/mês</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Badge variant="secondary" className="mb-2">
                        14 dias grátis
                      </Badge>
                      <ul className="space-y-2 text-sm">
                        {[
                          "Agendamentos ilimitados",
                          "Gestão de clientes",
                          "Múltiplos profissionais",
                          "QR Code personalizado",
                          "Relatórios e estatísticas",
                        ].map((feature) => (
                          <li key={feature} className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-primary" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <Button
                        onClick={() => handleActivateSubscription("monthly")}
                        disabled={actionLoading}
                        className="w-full"
                        variant="hero"
                      >
                        {actionLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processando...
                          </>
                        ) : (
                          "Começar Grátis"
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Annual Plan */}
                  <Card className="border-2 border-accent/20 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-accent text-accent-foreground text-xs px-3 py-1 rounded-bl-lg font-semibold">
                      Poupe €20
                    </div>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Check className="h-5 w-5 text-accent" />
                        Plano Anual
                      </CardTitle>
                      <div className="pt-2">
                        <span className="text-3xl font-bold">€99,99</span>
                        <span className="text-muted-foreground">/ano</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Equivalente a €8,33/mês
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Badge variant="outline" className="mb-2 border-accent text-accent">
                        Melhor valor
                      </Badge>
                      <ul className="space-y-2 text-sm">
                        {[
                          "Tudo do plano mensal",
                          "2 meses grátis",
                          "Suporte prioritário",
                          "Acesso antecipado a novidades",
                          "Sem aumentos de preço",
                        ].map((feature) => (
                          <li key={feature} className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-accent" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <Button
                        onClick={() => handleActivateSubscription("annual")}
                        disabled={actionLoading}
                        className="w-full"
                        variant="accent"
                      >
                        {actionLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processando...
                          </>
                        ) : (
                          "Ativar Plano Anual"
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <p className="text-xs text-center text-muted-foreground pt-2">
                  🔒 Processamento seguro via Stripe • Cancele quando quiser
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};
