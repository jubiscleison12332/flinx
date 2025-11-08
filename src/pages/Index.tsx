import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Users, Sparkles, Clock, TrendingUp, Shield, Check, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import heroBackground from "@/assets/hero-background.jpg";
import flinxLogo from "@/assets/flinx-logo.png";
import { Badge } from "@/components/ui/badge";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border/50 backdrop-blur-sm bg-background/80 fixed top-0 w-full z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={flinxLogo} alt="Flinx Logo" className="h-10 w-10" />
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Flinx
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/auth">
              <Button variant="ghost">Entrar</Button>
            </Link>
            <Link to="/auth">
              <Button variant="hero">Começar Grátis</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        className="relative pt-32 pb-20 px-4 overflow-hidden"
        style={{
          backgroundImage: `url(${heroBackground})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/70 to-background" />
        
        <div className="container mx-auto relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-block">
              <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
                ✨ Plataforma de Agendamentos #1 em Portugal
              </span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold leading-tight">
              O Sistema de Agendamentos Moderno para{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Barbearias e Salões
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Agendamentos inteligentes, link exclusivo para autoagendamento, gestão completa e relatórios. Tudo no mesmo lugar.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Link to="/auth">
                <Button variant="hero" size="xl" className="w-full sm:w-auto">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Criar Conta
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="xl" className="w-full sm:w-auto">
                  Entrar
                </Button>
              </Link>
            </div>
            
            <div className="flex items-center justify-center gap-8 pt-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span>14 Dias Grátis</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span>Sem Cartão de Crédito</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span>Setup em 5 Minutos</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Free Trial Highlight */}
      <section className="py-16 px-4 bg-gradient-to-br from-primary/10 via-accent/10 to-primary/10">
        <div className="container mx-auto">
          <Card className="max-w-4xl mx-auto border-primary/20 bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-12 pb-12 text-center space-y-6">
              <div className="inline-block">
                <Badge className="text-lg px-6 py-2">
                  <Zap className="mr-2 h-5 w-5" />
                  Comece Hoje Mesmo
                </Badge>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold">
                Os primeiros 14 dias são{" "}
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  100% grátis
                </span>
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Não precisa de cartão até escolher um plano. Experimente todas as funcionalidades sem compromisso.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4 bg-secondary/30">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Tudo para gerenciar seu negócio
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Ferramentas profissionais criadas especificamente para barbearias e salões
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            <Card className="border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center mb-4">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <CardTitle>Autoagendamentos com Link Exclusivo</CardTitle>
                <CardDescription>
                  Compartilhe seu link personalizado nas redes sociais. Clientes marcam sozinhos, 24/7.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-accent to-accent-glow flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <CardTitle>Profissionais, Serviços e Horários</CardTitle>
                <CardDescription>
                  Gerencie sua equipe, serviços, preços e disponibilidade. Tudo sincronizado automaticamente.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <CardTitle>Relatórios e Clientes</CardTitle>
                <CardDescription>
                  Acompanhe receitas, histórico de clientes e notificações em tempo real.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Escolha o plano ideal para você
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Sem fidelização • Cancele quando quiser • 14 dias grátis incluídos
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Plano Mensal */}
            <Card className="border-border/50 hover:border-primary/50 transition-all duration-300 relative">
              <CardHeader>
                <CardTitle className="text-2xl">Plano Mensal</CardTitle>
                <div className="mt-4">
                  <span className="text-5xl font-bold">€9,99</span>
                  <span className="text-muted-foreground"> / mês</span>
                </div>
                <CardDescription className="mt-2">
                  Acesso total a todos os recursos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Agendamentos ilimitados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Profissionais e serviços ilimitados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Autoagendamento via link exclusivo</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Notificações em tempo real</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Relatórios e análises</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Calendário inteligente</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Gestão de clientes</span>
                  </li>
                </ul>
                <Link to="/auth" className="block">
                  <Button variant="outline" className="w-full" size="lg">
                    Experimentar 14 Dias Grátis
                  </Button>
                </Link>
                <p className="text-xs text-center text-muted-foreground">
                  Sem cartão • Cancele quando quiser
                </p>
              </CardContent>
            </Card>

            {/* Plano Anual */}
            <Card className="border-primary/50 hover:border-primary transition-all duration-300 relative shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <Badge className="bg-gradient-to-r from-primary to-accent text-white">
                  🎉 Poupe 2 Meses
                </Badge>
              </div>
              <CardHeader>
                <CardTitle className="text-2xl">Plano Anual</CardTitle>
                <div className="mt-4">
                  <span className="text-5xl font-bold">€99,99</span>
                  <span className="text-muted-foreground"> / ano</span>
                </div>
                <CardDescription className="mt-2">
                  Equivalente a €8,33/mês • Economize €19,89 por ano
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Agendamentos ilimitados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Profissionais e serviços ilimitados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Autoagendamento via link exclusivo</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Notificações em tempo real</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Relatórios e análises</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Calendário inteligente</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Gestão de clientes</span>
                  </li>
                </ul>
                <Link to="/auth" className="block">
                  <Button variant="hero" className="w-full" size="lg">
                    Experimentar 14 Dias Grátis
                  </Button>
                </Link>
                <p className="text-xs text-center text-muted-foreground">
                  Sem cartão • Cancele quando quiser
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-primary/10 via-accent/10 to-primary/10">
        <div className="container mx-auto">
          <Card className="max-w-4xl mx-auto border-primary/20 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-12 pb-12 text-center space-y-6">
              <h2 className="text-4xl md:text-5xl font-bold">
                Pronto para transformar seu negócio?
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Junte-se a centenas de profissionais que já estão usando o Flinx 
                para gerenciar seus agendamentos de forma inteligente.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Link to="/auth">
                  <Button variant="hero" size="xl">
                    Começar Agora - Grátis por 14 Dias
                  </Button>
                </Link>
              </div>
              <p className="text-sm text-muted-foreground pt-4">
                Sem cartão de crédito • Sem fidelização • Cancele quando quiser
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-12 px-4 bg-secondary/20">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex flex-col items-center md:items-start gap-2">
              <div className="flex items-center gap-3">
                <img src={flinxLogo} alt="Flinx Logo" className="h-8 w-8" />
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Flinx
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Sistema de agendamentos moderno para profissionais
              </p>
            </div>
            <div className="flex flex-col items-center md:items-end gap-2">
              <p className="text-sm text-muted-foreground">
                Suporte: suporte@flinx.pt
              </p>
              <p className="text-sm text-muted-foreground">
                © 2025 Flinx. Todos os direitos reservados.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
