import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calendar as CalendarIcon, Clock, User, Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";

interface Appointment {
  id: string;
  appointment_time: string;
  client_name: string;
  status: string;
  service: {
    name: string;
    duration_minutes: number;
  };
  professional: {
    name: string;
  };
}

export const DashboardCalendar = ({ businessId }: { businessId: string }) => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    if (selectedDate) {
      fetchAppointments();
    }
  }, [selectedDate, businessId]);

  const fetchAppointments = async () => {
    if (!selectedDate) return;
    
    setLoading(true);
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      
      const { data, error } = await supabase
        .from("appointment")
        .select(`
          id,
          appointment_time,
          client_name,
          status,
          service:service_id(name, duration_minutes),
          professional:professional_id(name)
        `)
        .eq("business_id", businessId)
        .eq("appointment_date", dateStr)
        .order("appointment_time", { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Erro ao carregar agendamentos");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      pendente: { label: "Pendente", variant: "default" },
      confirmado: { label: "Confirmado", variant: "secondary" },
      concluido: { label: "Concluído", variant: "outline" },
      cancelado: { label: "Cancelado", variant: "destructive" },
    };
    const statusInfo = statusMap[status] || { label: status, variant: "default" };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const getAvailableSlots = () => {
    const allSlots = [];
    for (let hour = 9; hour < 19; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        allSlots.push(`${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`);
      }
    }

    const bookedTimes = new Set(appointments.map((apt) => apt.appointment_time));
    return allSlots.map((slot) => ({
      time: slot,
      available: !bookedTimes.has(slot),
    }));
  };

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary" />
            Agenda
          </span>
          <Button size="sm" onClick={() => navigate("/appointments/new")} className="gap-2">
            <Plus className="h-4 w-4" />
            Novo Agendamento
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => {
                setSelectedDate(date);
                setShowDialog(true);
              }}
              locale={ptBR}
              className="rounded-md border"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                {selectedDate ? format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR }) : "Selecione uma data"}
              </h3>
            </div>

            {loading ? (
              <p className="text-center text-muted-foreground py-4">Carregando...</p>
            ) : appointments.length === 0 ? (
              <div className="text-center py-8 space-y-3">
                <p className="text-muted-foreground">Nenhum agendamento para este dia</p>
                <Button size="sm" variant="outline" onClick={() => setShowDialog(true)}>
                  Ver Horários Disponíveis
                </Button>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="font-semibold">{apt.appointment_time.slice(0, 5)}</span>
                      </div>
                      {getStatusBadge(apt.status)}
                    </div>
                    <p className="text-sm font-medium">{apt.client_name}</p>
                    <p className="text-xs text-muted-foreground">{apt.service?.name}</p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <User className="h-3 w-3" />
                      <span>{apt.professional?.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Horários para {selectedDate && format(selectedDate, "d 'de' MMMM", { locale: ptBR })}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-4 gap-2">
              {getAvailableSlots().map((slot) => (
                <Button
                  key={slot.time}
                  variant={slot.available ? "outline" : "secondary"}
                  size="sm"
                  disabled={!slot.available}
                  onClick={() => {
                    if (slot.available) {
                      navigate("/appointments/new");
                      setShowDialog(false);
                    }
                  }}
                  className={slot.available ? "" : "opacity-50 cursor-not-allowed"}
                >
                  {slot.time}
                </Button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 border border-border rounded"></div>
                <span>Disponível</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-secondary rounded"></div>
                <span>Ocupado</span>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};
