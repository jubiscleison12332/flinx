import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Clock, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import flinxLogo from "@/assets/flinx-logo.png";

interface DaySchedule {
  open: string;
  close: string;
  closed: boolean;
}

interface Schedule {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

const ScheduleSettings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [newHoliday, setNewHoliday] = useState("");

  const [schedule, setSchedule] = useState<Schedule>({
    monday: { open: "09:00", close: "19:00", closed: false },
    tuesday: { open: "09:00", close: "19:00", closed: false },
    wednesday: { open: "09:00", close: "19:00", closed: false },
    thursday: { open: "09:00", close: "19:00", closed: false },
    friday: { open: "09:00", close: "19:00", closed: false },
    saturday: { open: "09:00", close: "19:00", closed: false },
    sunday: { open: "09:00", close: "19:00", closed: true },
  });

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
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
        .select("id, schedule, holidays")
        .eq("owner_id", user.id)
        .single();

      if (businessError || !business) {
        toast({
          title: "Erro ao carregar dados",
          description: "Não foi possível encontrar o seu negócio",
          variant: "destructive",
        });
        return;
      }

      setBusinessId(business.id);
      if (business.schedule) {
        setSchedule(business.schedule as any);
      }
      if (business.holidays) {
        setHolidays(business.holidays as any);
      }
    } catch (error: any) {
      console.error("Error fetching schedule:", error);
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!businessId) {
      toast({
        title: "Erro",
        description: "ID do negócio não encontrado. Tente recarregar a página.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from("business")
        .update({
          schedule: schedule as any,
          holidays: holidays as any,
        })
        .eq("id", businessId);

      if (error) throw error;

      toast({
        title: "✅ Configurações salvas",
        description: "Os horários foram atualizados com sucesso!",
      });
    } catch (error: any) {
      console.error("Error saving schedule:", error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Não foi possível salvar os horários.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateDay = (day: keyof Schedule, field: keyof DaySchedule, value: string | boolean) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day],
        [field]: value,
      },
    });
  };

  const addHoliday = () => {
    if (newHoliday && !holidays.includes(newHoliday)) {
      setHolidays([...holidays, newHoliday]);
      setNewHoliday("");
    }
  };

  const removeHoliday = (date: string) => {
    setHolidays(holidays.filter((h) => h !== date));
  };

  const dayLabels: Record<keyof Schedule, string> = {
    monday: "Segunda-feira",
    tuesday: "Terça-feira",
    wednesday: "Quarta-feira",
    thursday: "Quinta-feira",
    friday: "Sexta-feira",
    saturday: "Sábado",
    sunday: "Domingo",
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
        className="container mx-auto px-4 py-8 max-w-4xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <Clock className="h-8 w-8 text-primary" />
            Configurar Horários
          </h1>
          <p className="text-muted-foreground">
            Defina os horários de funcionamento e dias fechados
          </p>
        </div>

        <div className="space-y-6">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle>Horário de Funcionamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(Object.keys(schedule) as Array<keyof Schedule>).map((day) => (
                <motion.div
                  key={day}
                  className="flex items-center gap-4 p-4 border rounded-xl"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="flex items-center gap-3 w-40">
                    <Switch
                      checked={!schedule[day].closed}
                      onCheckedChange={(checked) => updateDay(day, "closed", !checked)}
                    />
                    <Label className="font-medium">{dayLabels[day]}</Label>
                  </div>

                  {!schedule[day].closed && (
                    <div className="flex items-center gap-3 flex-1">
                      <div>
                        <Label className="text-xs text-muted-foreground">Abertura</Label>
                        <Input
                          type="time"
                          value={schedule[day].open}
                          onChange={(e) => updateDay(day, "open", e.target.value)}
                          className="w-32"
                        />
                      </div>
                      <span className="text-muted-foreground">até</span>
                      <div>
                        <Label className="text-xs text-muted-foreground">Fecho</Label>
                        <Input
                          type="time"
                          value={schedule[day].close}
                          onChange={(e) => updateDay(day, "close", e.target.value)}
                          className="w-32"
                        />
                      </div>
                    </div>
                  )}

                  {schedule[day].closed && (
                    <span className="text-muted-foreground text-sm">Fechado</span>
                  )}
                </motion.div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle>Feriados e Dias Especiais Fechados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={newHoliday}
                  onChange={(e) => setNewHoliday(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="flex-1"
                />
                <Button onClick={addHoliday} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Adicionar
                </Button>
              </div>

              {holidays.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-4">
                  Nenhum feriado ou dia fechado configurado
                </p>
              ) : (
                <div className="space-y-2">
                  {holidays.map((date) => (
                    <motion.div
                      key={date}
                      className="flex items-center justify-between p-3 border rounded-lg"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <span className="font-medium">
                        {new Date(date + "T00:00:00").toLocaleDateString("pt-PT", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeHoliday(date)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Button onClick={handleSave} disabled={loading} className="w-full">
            {loading ? "Salvando..." : "Salvar Configurações"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default ScheduleSettings;
