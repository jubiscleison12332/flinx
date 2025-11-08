import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, TrendingUp, Euro, Users, Calendar, Scissors } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import flinxLogo from "@/assets/flinx-logo.png";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

interface Stats {
  totalAppointments: number;
  totalRevenue: number;
  activeProfessionals: number;
  completedAppointments: number;
}

const Reports = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState<Stats>({
    totalAppointments: 0,
    totalRevenue: 0,
    activeProfessionals: 0,
    completedAppointments: 0,
  });
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [serviceData, setServiceData] = useState<any[]>([]);
  const [professionalData, setProfessionalData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const COLORS = ["#7c3aed", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"];

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Erro de autenticação",
          description: "Você precisa estar logado",
          variant: "destructive",
        });
        return;
      }

      const { data: business, error: businessError } = await supabase
        .from("business")
        .select("id")
        .eq("owner_id", user.id)
        .single();

      if (businessError || !business) {
        toast({
          title: "Erro",
          description: "Não foi possível encontrar o seu negócio",
          variant: "destructive",
        });
        return;
      }

      // Fetch appointments with services
      const { data: appointments, error: appointmentsError } = await supabase
        .from("appointment")
        .select(`
          *,
          service:service_id (name, price),
          professional:professional_id (name)
        `)
        .eq("business_id", business.id);

      if (appointmentsError) throw appointmentsError;
      if (!appointments) {
        setStats({
          totalAppointments: 0,
          totalRevenue: 0,
          activeProfessionals: 0,
          completedAppointments: 0,
        });
        return;
      }

      // Calculate stats
      const completed = appointments.filter((a) => a.status === "concluido");
      const totalRevenue = completed.reduce(
        (sum, apt) => sum + (apt.service?.price || 0),
        0
      );

      const { data: professionals } = await supabase
        .from("professional")
        .select("id")
        .eq("business_id", business.id);

      setStats({
        totalAppointments: appointments.length,
        totalRevenue,
        activeProfessionals: professionals?.length || 0,
        completedAppointments: completed.length,
      });

      // Monthly data
      const monthlyMap = new Map<string, number>();
      appointments.forEach((apt) => {
        const month = new Date(apt.appointment_date).toLocaleDateString("pt-PT", {
          month: "short",
        });
        monthlyMap.set(month, (monthlyMap.get(month) || 0) + 1);
      });

      setMonthlyData(
        Array.from(monthlyMap.entries()).map(([month, count]) => ({
          month,
          agendamentos: count,
        }))
      );

      // Service popularity
      const serviceMap = new Map<string, number>();
      appointments.forEach((apt) => {
        const serviceName = apt.service?.name || "Sem serviço";
        serviceMap.set(serviceName, (serviceMap.get(serviceName) || 0) + 1);
      });

      setServiceData(
        Array.from(serviceMap.entries())
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
      );

      // Professional performance
      const professionalMap = new Map<string, { appointments: number; revenue: number }>();
      appointments.forEach((apt) => {
        const profName = apt.professional?.name || "Sem profissional";
        const current = professionalMap.get(profName) || { appointments: 0, revenue: 0 };
        professionalMap.set(profName, {
          appointments: current.appointments + 1,
          revenue: current.revenue + (apt.service?.price || 0),
        });
      });

      setProfessionalData(
        Array.from(professionalMap.entries()).map(([name, data]) => ({
          name,
          agendamentos: data.appointments,
          receita: data.revenue,
        }))
      );
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={flinxLogo} alt="Flinx Logo" className="h-10 w-10" />
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Flinx
              </span>
              <p className="text-xs text-muted-foreground">Minha Barbearia</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate("/dashboard")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Painel
          </Button>
        </div>
      </header>

      <motion.div
        className="container mx-auto px-4 py-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <TrendingUp className="h-8 w-8 text-primary" />
            Relatórios e Estatísticas
          </h1>
          <p className="text-muted-foreground">
            Analise o desempenho do seu negócio
          </p>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">Carregando relatórios...</p>
        ) : (
          <>
            {/* Stats Cards */}
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">
                    Total de Agendamentos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    <span className="text-3xl font-bold">{stats.totalAppointments}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-accent to-accent/80 text-accent-foreground">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">
                    Receita Total
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Euro className="h-5 w-5" />
                    <span className="text-3xl font-bold">
                      {stats.totalRevenue.toFixed(2)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-secondary to-secondary/80 text-secondary-foreground">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">
                    Profissionais Ativos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    <span className="text-3xl font-bold">{stats.activeProfessionals}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-muted to-muted/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    Agendamentos Concluídos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Scissors className="h-5 w-5" />
                    <span className="text-3xl font-bold">{stats.completedAppointments}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle>Agendamentos por Mês</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="agendamentos"
                        stroke="#7c3aed"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle>Serviços Mais Populares</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={serviceData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => entry.name}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {serviceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/50 lg:col-span-2">
                <CardHeader>
                  <CardTitle>Desempenho por Profissional</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={professionalData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="agendamentos" fill="#7c3aed" />
                      <Bar dataKey="receita" fill="#a78bfa" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default Reports;
