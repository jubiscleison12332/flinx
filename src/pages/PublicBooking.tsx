import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Clock, Scissors } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { TimeSlotSelector } from "@/components/TimeSlotSelector";

const bookingSchema = z.object({
  client_name: z.string().trim().min(2).max(100),
  client_phone: z.string().trim().min(9).max(20),
  client_email: z.string().trim().email().max(255).optional().or(z.literal("")),
  service_id: z.string().uuid(),
  appointment_date: z.string().min(1),
  appointment_time: z.string().min(1),
});

const PublicBooking = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [business, setBusiness] = useState<any>(null);
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    client_name: "",
    client_phone: "",
    client_email: "",
    service_id: "",
    professional_id: "",
    appointment_date: "",
    appointment_time: "",
    notes: "",
  });

  useEffect(() => {
    if (slug) fetchBusinessData();
  }, [slug]);

  const fetchBusinessData = async () => {
    try {
      setLoading(true);
      const { data: businessData, error } = await supabase
        .from("business")
        .select("*")
        .eq("slug", slug)
        .single();

      if (error || !businessData) {
        toast({ title: "Estabelecimento não encontrado", variant: "destructive" });
        navigate("/");
        return;
      }

      setBusiness(businessData);

      const [profRes, servRes] = await Promise.all([
        supabase.from("professional").select("*").eq("business_id", businessData.id).order("name"),
        supabase.from("service").select("*").eq("business_id", businessData.id).order("name"),
      ]);

      setProfessionals(profRes.data || []);
      setServices(servRes.data || []);
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validatedData = bookingSchema.parse(formData);
      setSubmitting(true);

      // Check for conflicting appointments (verification for selected date and time)
      const { data: existingAppointments } = await supabase
        .from("appointment")
        .select("*")
        .eq("professional_id", formData.professional_id || professionals[0]?.id)
        .eq("appointment_date", validatedData.appointment_date)
        .eq("appointment_time", validatedData.appointment_time)
        .neq("status", "cancelado");

      if (existingAppointments && existingAppointments.length > 0) {
        toast({
          title: "❌ Horário indisponível",
          description: "Este horário já foi reservado. Por favor, escolha outro horário.",
          variant: "destructive",
        });
        setSubmitting(false);
        return;
      }

      // Check if client already exists by phone
      const { data: existingClient } = await supabase
        .from("clients")
        .select("id, name")
        .eq("business_id", business.id)
        .eq("phone", validatedData.client_phone)
        .maybeSingle();

      // If client doesn't exist, create a new one
      if (!existingClient) {
        await supabase.from("clients").insert({
          business_id: business.id,
          name: validatedData.client_name,
          phone: validatedData.client_phone,
          email: validatedData.client_email || null,
        });
      }

      const { error } = await supabase.from("appointment").insert({
        business_id: business.id,
        professional_id: formData.professional_id || professionals[0]?.id,
        service_id: validatedData.service_id,
        client_name: validatedData.client_name,
        client_phone: validatedData.client_phone,
        client_email: validatedData.client_email || null,
        appointment_date: validatedData.appointment_date,
        appointment_time: validatedData.appointment_time,
        notes: formData.notes || null,
        status: "pendente",
      });

      if (error) throw error;

      toast({
        title: "✅ Agendamento confirmado!",
        description: `Seu horário foi marcado para ${format(
          new Date(validatedData.appointment_date + "T00:00:00"),
          "dd/MM/yyyy",
          { locale: ptBR }
        )} às ${validatedData.appointment_time}`,
      });

      setFormData({
        client_name: "", client_phone: "", client_email: "",
        service_id: "", professional_id: "", appointment_date: "", appointment_time: "", notes: "",
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({ title: "Erro de validação", description: error.errors[0].message, variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getNextAvailableDates = () => {
    if (!business?.schedule) return [];
    const dates: string[] = [];
    let currentDate = startOfDay(new Date());
    
    const dayMap: Record<string, string> = {
      "segunda-feira": "monday", "terça-feira": "tuesday", "quarta-feira": "wednesday",
      "quinta-feira": "thursday", "sexta-feira": "friday", "sábado": "saturday", "domingo": "sunday",
    };

    while (dates.length < 30) {
      const dateStr = format(currentDate, "yyyy-MM-dd");
      const dayOfWeek = format(currentDate, "EEEE", { locale: ptBR }).toLowerCase();
      const scheduleKey = dayMap[dayOfWeek];
      const daySchedule = business.schedule?.[scheduleKey];
      
      if (daySchedule && !daySchedule.closed && !business.holidays?.includes(dateStr)) {
        dates.push(dateStr);
      }
      currentDate = addDays(currentDate, 1);
    }
    return dates;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
        <div className="text-center">
          <Scissors className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!business) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            {business.logo_url && (
              <img src={business.logo_url} alt={business.name} className="h-16 w-16 rounded-xl object-cover border-2 border-primary/20" />
            )}
            <div>
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                {business.name}
              </h1>
              {business.description && <p className="text-sm text-muted-foreground mt-1">{business.description}</p>}
            </div>
          </div>
        </div>
      </header>

      <motion.div className="container mx-auto px-4 py-8 max-w-4xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold mb-2">Agende seu horário</h2>
          <p className="text-muted-foreground">Escolha o serviço, profissional e horário</p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scissors className="h-5 w-5 text-primary" />
              Nossos Serviços
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((service) => (
                <motion.div
                  key={service.id}
                  className={`p-4 border rounded-xl cursor-pointer transition-all ${
                    formData.service_id === service.id
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setFormData({ ...formData, service_id: service.id })}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <h3 className="font-semibold mb-1">{service.name}</h3>
                  {service.description && <p className="text-sm text-muted-foreground mb-2">{service.description}</p>}
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-primary">€{service.price.toFixed(2)}</span>
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {service.duration_minutes} min
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Dados do Agendamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {professionals.length > 0 && (
                <div>
                  <Label>Profissional *</Label>
                  <Select value={formData.professional_id} onValueChange={(v) => setFormData({ ...formData, professional_id: v })} required>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {professionals.map((prof) => (
                        <SelectItem key={prof.id} value={prof.id}>{prof.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Data *</Label>
                <Select value={formData.appointment_date} onValueChange={(v) => setFormData({ ...formData, appointment_date: v, appointment_time: "" })} required>
                  <SelectTrigger><SelectValue placeholder="Selecione a data" /></SelectTrigger>
                  <SelectContent>
                    {getNextAvailableDates().map((date) => (
                      <SelectItem key={date} value={date}>
                        {format(new Date(date + "T00:00:00"), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.appointment_date && formData.service_id && (formData.professional_id || professionals[0]) && (
                <div className="col-span-full">
                  <Label>Horário *</Label>
                  <TimeSlotSelector
                    businessId={business.id}
                    professionalId={formData.professional_id || professionals[0]?.id}
                    serviceId={formData.service_id}
                    selectedDate={formData.appointment_date}
                    selectedTime={formData.appointment_time}
                    onTimeSelect={(time) => setFormData({ ...formData, appointment_time: time })}
                  />
                </div>
              )}

              <div>
                <Label>Seu Nome *</Label>
                <Input value={formData.client_name} onChange={(e) => setFormData({ ...formData, client_name: e.target.value })} placeholder="Nome completo" required maxLength={100} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Telefone *</Label>
                  <Input type="tel" value={formData.client_phone} onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })} placeholder="+351 912 345 678" required maxLength={20} />
                </div>
                <div>
                  <Label>Email (opcional)</Label>
                  <Input type="email" value={formData.client_email} onChange={(e) => setFormData({ ...formData, client_email: e.target.value })} placeholder="seu@email.com" maxLength={255} />
                </div>
              </div>

              <div>
                <Label>Observações</Label>
                <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Alguma observação..." rows={3} maxLength={500} />
              </div>

              <Button type="submit" className="w-full text-lg py-6" disabled={submitting || !formData.service_id}>
                {submitting ? "Agendando..." : "Confirmar Agendamento"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default PublicBooking;