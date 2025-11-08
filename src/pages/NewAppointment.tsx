import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import flinxLogo from "@/assets/flinx-logo.png";
import { TimeSlotSelector } from "@/components/TimeSlotSelector";

interface Professional {
  id: string;
  name: string;
  specialty: string;
}

interface Service {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
}

interface Client {
  id: string;
  name: string;
  phone: string;
  email: string | null;
}

const NewAppointment = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [useExistingClient, setUseExistingClient] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [business, setBusiness] = useState<any>(null);

  const [formData, setFormData] = useState({
    professional_id: "",
    service_id: "",
    client_name: "",
    client_phone: "",
    client_email: "",
    appointment_date: "",
    appointment_time: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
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

      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id")
        .eq("owner_id", user.id)
        .single();

      if (businessError || !businessData) {
        toast({
          title: "Erro",
          description: "Não foi possível encontrar o seu negócio",
          variant: "destructive",
        });
        return;
      }

      setBusiness(businessData);

      const [professionalsRes, servicesRes, clientsRes] = await Promise.all([
        supabase
          .from("professional")
          .select("id, name, specialty")
          .eq("business_id", businessData.id)
          .order("name"),
        supabase
          .from("service")
          .select("id, name, duration_minutes, price")
          .eq("business_id", businessData.id)
          .order("name"),
        supabase
          .from("clients")
          .select("id, name, phone, email")
          .eq("business_id", businessData.id)
          .order("name"),
      ]);

      if (professionalsRes.error) throw professionalsRes.error;
      if (servicesRes.error) throw servicesRes.error;
      if (clientsRes.error) throw clientsRes.error;

      setProfessionals(professionalsRes.data || []);
      setServices(servicesRes.data || []);
      setClients(clientsRes.data || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast({
        title: "Erro ao carregar dados",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      setFormData({
        ...formData,
        client_name: client.name,
        client_phone: client.phone,
        client_email: client.email || "",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.professional_id || !formData.service_id || !formData.client_name ||
        !formData.client_phone || !formData.appointment_date || !formData.appointment_time) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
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

      // Check for conflicting appointments
      const { data: existingAppointments, error: checkError } = await supabase
        .from("appointment")
        .select("*")
        .eq("professional_id", formData.professional_id)
        .eq("appointment_date", formData.appointment_date)
        .eq("appointment_time", formData.appointment_time)
        .neq("status", "cancelado");

      if (checkError) throw checkError;

      if (existingAppointments && existingAppointments.length > 0) {
        toast({
          title: "❌ Horário indisponível",
          description: "Já existe um agendamento neste horário para este profissional",
          variant: "destructive",
        });
        return;
      }

      // If creating new client and not using existing, save to clients table
      if (!useExistingClient && formData.client_phone) {
        const { data: existingClient } = await supabase
          .from("clients")
          .select("id")
          .eq("business_id", business.id)
          .eq("phone", formData.client_phone)
          .maybeSingle();

        if (!existingClient) {
          await supabase.from("clients").insert({
            business_id: business.id,
            name: formData.client_name,
            phone: formData.client_phone,
            email: formData.client_email || null,
          });
        }
      }

      const { error } = await supabase.from("appointment").insert({
        business_id: business.id,
        professional_id: formData.professional_id,
        service_id: formData.service_id,
        client_name: formData.client_name,
        client_phone: formData.client_phone,
        client_email: formData.client_email || null,
        appointment_date: formData.appointment_date,
        appointment_time: formData.appointment_time,
        notes: formData.notes || null,
        status: "pendente",
      });

      if (error) throw error;

      toast({
        title: "✅ Agendamento criado",
        description: "O agendamento foi criado com sucesso!",
      });

      navigate("/appointments");
    } catch (error: any) {
      console.error("Error creating appointment:", error);
      toast({
        title: "Erro ao criar agendamento",
        description: error.message || "Não foi possível criar o agendamento.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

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
            Voltar ao Painel
          </Button>
        </div>
      </header>

      <motion.div
        className="container mx-auto px-4 py-8 max-w-2xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <Calendar className="h-8 w-8 text-primary" />
            Novo Agendamento
          </h1>
          <p className="text-muted-foreground">
            Preencha os dados para criar um novo agendamento
          </p>
        </div>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Dados do Agendamento</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="professional">Profissional *</Label>
                <Select
                  value={formData.professional_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, professional_id: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o profissional" />
                  </SelectTrigger>
                  <SelectContent>
                    {professionals.map((prof) => (
                      <SelectItem key={prof.id} value={prof.id}>
                        {prof.name} {prof.specialty && `- ${prof.specialty}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="service">Serviço *</Label>
                <Select
                  value={formData.service_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, service_id: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} - €{service.price.toFixed(2)} ({service.duration_minutes} min)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="date">Data *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.appointment_date}
                  onChange={(e) =>
                    setFormData({ ...formData, appointment_date: e.target.value, appointment_time: "" })
                  }
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              {formData.appointment_date && formData.professional_id && formData.service_id && (
                <div>
                  <Label>Horário *</Label>
                  <TimeSlotSelector
                    businessId={business?.id || ""}
                    professionalId={formData.professional_id}
                    serviceId={formData.service_id}
                    selectedDate={formData.appointment_date}
                    selectedTime={formData.appointment_time}
                    onTimeSelect={(time) => setFormData({ ...formData, appointment_time: time })}
                  />
                </div>
              )}

              <div className="space-y-4 p-4 border border-border rounded-lg">
                <div className="flex items-center justify-between">
                  <Label>Dados do Cliente</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setUseExistingClient(!useExistingClient);
                      if (!useExistingClient) {
                        setFormData({
                          ...formData,
                          client_name: "",
                          client_phone: "",
                          client_email: "",
                        });
                        setSelectedClientId("");
                      }
                    }}
                  >
                    {useExistingClient ? "Novo Cliente" : "Cliente Existente"}
                  </Button>
                </div>

                {useExistingClient ? (
                  <div>
                    <Label htmlFor="existing_client">Selecione o Cliente *</Label>
                    <Select
                      value={selectedClientId}
                      onValueChange={handleClientSelect}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um cliente" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.name} - {client.phone}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="client_name">Nome do Cliente *</Label>
                      <Input
                        id="client_name"
                        value={formData.client_name}
                        onChange={(e) =>
                          setFormData({ ...formData, client_name: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="client_phone">Telefone *</Label>
                      <Input
                        id="client_phone"
                        type="tel"
                        value={formData.client_phone}
                        onChange={(e) =>
                          setFormData({ ...formData, client_phone: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="client_email">Email (opcional)</Label>
                      <Input
                        id="client_email"
                        type="email"
                        value={formData.client_email}
                        onChange={(e) =>
                          setFormData({ ...formData, client_email: e.target.value })
                        }
                      />
                    </div>
                  </>
                )}
              </div>

              <div>
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Detalhes adicionais sobre o agendamento..."
                  rows={3}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Criando..." : "Criar Agendamento"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/appointments")}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default NewAppointment;
