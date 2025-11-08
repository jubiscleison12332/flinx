import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Calendar, Users, Briefcase, Clock, BarChart3, Link as LinkIcon } from "lucide-react";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

export const OnboardingModal = ({ open, onClose }: OnboardingModalProps) => {
  const features = [
    { icon: Calendar, text: "Agendamentos" },
    { icon: Users, text: "Profissionais" },
    { icon: Briefcase, text: "Serviços" },
    { icon: Users, text: "Clientes" },
    { icon: Clock, text: "Horários e folgas" },
    { icon: LinkIcon, text: "Link exclusivo para autoagendamento" },
    { icon: BarChart3, text: "Relatórios inteligentes" },
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            🎉 Bem-vindo ao Flinx!
          </DialogTitle>
          <DialogDescription className="text-base pt-2">
            O Flinx ajuda salões, barbearias e nail designers de Portugal a gerir:
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 py-4">
          {features.map((feature, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-primary/5">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <feature.icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium">{feature.text}</span>
            </div>
          ))}
        </div>

        <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-6 rounded-lg space-y-3">
          <h3 className="font-semibold text-lg">🎁 Oferta Especial</h3>
          <p className="text-sm">
            Comece hoje com <strong>14 dias totalmente grátis</strong>, com acesso ilimitado a todos os recursos premium.
          </p>
          <p className="text-sm">
            Após os 14 dias, o Flinx custa apenas <strong className="text-primary">€9,99/mês</strong>, 
            integrado com Stripe para pagamentos seguros.
          </p>
        </div>

        <DialogFooter>
          <Button onClick={onClose} size="lg" className="w-full sm:w-auto">
            Explorar o Flinx
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
