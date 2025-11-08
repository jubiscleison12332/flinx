import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CalendarCheck, Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import flinxLogo from "@/assets/flinx-logo.png";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Appointment {
  id: string;
  client_name: string;
  client_phone: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  professional: { name: string };
  service: { name: string; price: number };
}

const Appointments = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Erro de autenticação",
          description: "Você precisa estar logado",
          variant: "destructive",
        });
        navigate("/auth");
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

      const { data, error } = await supabase
        .from("appointment")
        .select(`
          *,
          professional:professional_id (name),
          service:service_id (name, price)
        `)
        .eq("business_id", business.id)
        .order("appointment_date", { ascending: false })
        .order("appointment_time", { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os agendamentos.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const validStatus = newStatus as "pendente" | "confirmado" | "concluido" | "cancelado";
      
      const { error } = await supabase
        .from("appointment")
        .update({ status: validStatus })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "✅ Status atualizado",
        description: "O status do agendamento foi atualizado com sucesso",
      });

      fetchAppointments();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pendente: { variant: "secondary", label: "Pendente" },
      confirmado: { variant: "default", label: "Confirmado" },
      concluido: { variant: "outline", label: "Concluído" },
      cancelado: { variant: "destructive", label: "Cancelado" },
    };

    const config = variants[status] || variants.pendente;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const filtered = appointments.filter((apt) => {
    const matchesSearch =
      apt.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.client_phone.includes(searchTerm);
    const matchesStatus = statusFilter === "all" || apt.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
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
            Voltar
          </Button>
        </div>
      </header>

      <motion.div
        className="container mx-auto px-4 py-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
              <CalendarCheck className="h-8 w-8 text-primary" />
              Agendamentos
            </h1>
          </div>
          <Button onClick={() => navigate("/appointments/new")} className="gap-2">
            <Plus className="h-4 w-4" />
            Novo
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="concluido">Concluído</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lista ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center py-8">Carregando...</p>
            ) : filtered.length === 0 ? (
              <p className="text-center py-8">Nenhum agendamento.</p>
            ) : (
              <div className="space-y-4">
                {filtered.map((apt) => (
                  <motion.div
                    key={apt.id}
                    className="border rounded-xl p-4"
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">{apt.client_name}</h3>
                          {getStatusBadge(apt.status)}
                        </div>
                        <p className="text-sm">📞 {apt.client_phone}</p>
                        <p className="text-sm">👤 {apt.professional.name}</p>
                        <p className="text-sm">
                          📅 {format(new Date(apt.appointment_date), "dd/MM/yyyy", { locale: ptBR })} às {apt.appointment_time}
                        </p>
                      </div>
                      <Select
                        value={apt.status}
                        onValueChange={(v) => handleStatusChange(apt.id, v)}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pendente">Pendente</SelectItem>
                          <SelectItem value="confirmado">Confirmado</SelectItem>
                          <SelectItem value="concluido">Concluído</SelectItem>
                          <SelectItem value="cancelado">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Appointments;
