import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Users, Plus, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import flinxLogo from "@/assets/flinx-logo.png";

interface Professional {
  id: string;
  name: string;
  specialty: string;
  available_start: string;
  available_end: string;
  breaks: any;
  photo_url?: string;
}

interface DayAvailability {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
}

const Professionals = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<Professional | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    specialty: "",
    available_start: "09:00",
    available_end: "18:00",
    breakStart: "",
    breakEnd: "",
  });

  const [workDays, setWorkDays] = useState<DayAvailability>({
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: false,
    sunday: false,
  });

  useEffect(() => {
    fetchProfessionals();
  }, []);

  const fetchProfessionals = async () => {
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
          title: "Erro ao carregar negócio",
          description: "Não foi possível encontrar o seu negócio. Certifique-se de que está logado corretamente.",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase
        .from("professional")
        .select("*")
        .eq("business_id", business.id)
        .order("name");

      if (error) throw error;
      setProfessionals(data || []);
    } catch (error: any) {
      console.error("Error fetching professionals:", error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível carregar os profissionais.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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
          description: "Não foi possível encontrar o seu negócio. Verifique sua conexão.",
          variant: "destructive",
        });
        return;
      }

      const breaks = formData.breakStart && formData.breakEnd
        ? [{ start: formData.breakStart, end: formData.breakEnd }]
        : [];

      const professionalData = {
        name: formData.name,
        specialty: formData.specialty,
        available_start: formData.available_start,
        available_end: formData.available_end,
        breaks,
        business_id: business.id,
      };

      let professionalId: string;

      if (editingProfessional) {
        const { error } = await supabase
          .from("professional")
          .update(professionalData)
          .eq("id", editingProfessional.id);

        if (error) throw error;
        professionalId = editingProfessional.id;

        toast({
          title: "✅ Profissional atualizado",
          description: "Os dados foram atualizados com sucesso!",
        });
      } else {
        const { data: newProf, error } = await supabase
          .from("professional")
          .insert(professionalData)
          .select()
          .single();

        if (error) throw error;
        professionalId = newProf.id;

        toast({
          title: "✅ Profissional adicionado",
          description: "Novo profissional cadastrado com sucesso!",
        });
      }

      // Save work days
      const selectedDays = Object.entries(workDays)
        .filter(([_, isSelected]) => isSelected)
        .map(([day]) => day);

      // Delete old availability
      await supabase
        .from("professional_availability")
        .delete()
        .eq("professional_id", professionalId);

      // Insert new availability
      if (selectedDays.length > 0) {
        const dayMap: Record<string, "segunda" | "terca" | "quarta" | "quinta" | "sexta" | "sabado" | "domingo"> = {
          monday: "segunda",
          tuesday: "terca",
          wednesday: "quarta",
          thursday: "quinta",
          friday: "sexta",
          saturday: "sabado",
          sunday: "domingo",
        };

        const { error: availError } = await supabase
          .from("professional_availability")
          .insert(
            selectedDays.map((day) => ({
              professional_id: professionalId,
              day_of_week: dayMap[day],
            }))
          );

        if (availError) throw availError;
      }

      setIsDialogOpen(false);
      resetForm();
      fetchProfessionals();
    } catch (error: any) {
      console.error("Error saving professional:", error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Não foi possível salvar o profissional.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este profissional?")) return;

    try {
      const { error } = await supabase
        .from("professional")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Profissional removido com sucesso!",
      });

      fetchProfessionals();
    } catch (error) {
      console.error("Error deleting professional:", error);
      toast({
        title: "Erro",
        description: "Não foi possível remover o profissional.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (professional: Professional) => {
    setEditingProfessional(professional);
    setFormData({
      name: professional.name,
      specialty: professional.specialty || "",
      available_start: professional.available_start || "09:00",
      available_end: professional.available_end || "18:00",
      breakStart: professional.breaks?.[0]?.start || "",
      breakEnd: professional.breaks?.[0]?.end || "",
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      specialty: "",
      available_start: "09:00",
      available_end: "18:00",
      breakStart: "",
      breakEnd: "",
    });
    setWorkDays({
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: false,
      sunday: false,
    });
    setEditingProfessional(null);
  };

  const filteredProfessionals = professionals.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.specialty || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
              <Users className="h-8 w-8 text-primary" />
              Gerir Profissionais
            </h1>
            <p className="text-muted-foreground">
              Adicione, edite e gerencie os profissionais da sua barbearia
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="gap-2">
                <Plus className="h-4 w-4" />
                Adicionar Profissional
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProfessional ? "Editar Profissional" : "Novo Profissional"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="specialty">Especialidade</Label>
                  <Input
                    id="specialty"
                    placeholder="Ex: Barbeiro, Nail Designer, Cabeleireira"
                    value={formData.specialty}
                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start">Horário de Início</Label>
                    <Input
                      id="start"
                      type="time"
                      value={formData.available_start}
                      onChange={(e) => setFormData({ ...formData, available_start: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="end">Horário de Fim</Label>
                    <Input
                      id="end"
                      type="time"
                      value={formData.available_end}
                      onChange={(e) => setFormData({ ...formData, available_end: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block">Dias de Trabalho</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(workDays).map(([day, checked]) => (
                      <div key={day} className="flex items-center space-x-2">
                        <Checkbox
                          id={day}
                          checked={checked}
                          onCheckedChange={(checked) =>
                            setWorkDays({ ...workDays, [day]: checked as boolean })
                          }
                        />
                        <Label htmlFor={day} className="capitalize cursor-pointer">
                          {day === "monday" && "Segunda"}
                          {day === "tuesday" && "Terça"}
                          {day === "wednesday" && "Quarta"}
                          {day === "thursday" && "Quinta"}
                          {day === "friday" && "Sexta"}
                          {day === "saturday" && "Sábado"}
                          {day === "sunday" && "Domingo"}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="breakStart">Intervalo - Início</Label>
                    <Input
                      id="breakStart"
                      type="time"
                      value={formData.breakStart}
                      onChange={(e) => setFormData({ ...formData, breakStart: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="breakEnd">Intervalo - Fim</Label>
                    <Input
                      id="breakEnd"
                      type="time"
                      value={formData.breakEnd}
                      onChange={(e) => setFormData({ ...formData, breakEnd: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1">
                    {editingProfessional ? "Atualizar" : "Adicionar"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Lista de Profissionais</span>
              <Input
                placeholder="Buscar profissional..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-xs"
              />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Carregando...</p>
            ) : filteredProfessionals.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhum profissional encontrado. Adicione o primeiro!
              </p>
            ) : (
              <div className="space-y-4">
                {filteredProfessionals.map((professional) => (
                  <motion.div
                    key={professional.id}
                    className="flex items-center justify-between p-4 border rounded-xl hover:bg-accent/5 transition-colors"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{professional.name}</h3>
                      <p className="text-sm text-muted-foreground">{professional.specialty || "Sem especialidade"}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Horário: {professional.available_start} - {professional.available_end}
                      </p>
                      {professional.breaks && professional.breaks.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Intervalo: {professional.breaks[0].start} - {professional.breaks[0].end}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(professional)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(professional.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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

export default Professionals;
