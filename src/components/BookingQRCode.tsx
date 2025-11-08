import { useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Download, Link2, Copy, QrCode, Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface BookingQRCodeProps {
  slug: string;
  businessName?: string;
}

const BookingQRCode = ({ slug, businessName = "seu negócio" }: BookingQRCodeProps) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const bookingLink = `${window.location.origin}/agendar/${slug}`;

  const copyLink = () => {
    navigator.clipboard.writeText(bookingLink);
    toast({
      title: "✅ Link copiado!",
      description: "O link de agendamento foi copiado para a área de transferência",
    });
  };

  const downloadQRCode = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    // Convert SVG to PNG
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    canvas.width = 512;
    canvas.height = 512;

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, 512, 512);

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `qrcode-${slug}.png`;
            link.click();
            URL.revokeObjectURL(url);

            toast({
              title: "✅ QR Code baixado!",
              description: "A imagem foi salva no seu dispositivo",
            });
          }
        });
      }
    };

    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Agendar com ${businessName}`,
          text: `Faça seu agendamento online!`,
          url: bookingLink,
        });
        toast({
          title: "✅ Compartilhado!",
          description: "Link compartilhado com sucesso",
        });
      } catch (error) {
        // User cancelled share or error occurred
      }
    } else {
      copyLink();
    }
  };

  return (
    <Card className="border-primary/50 bg-gradient-to-br from-primary/10 to-accent/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <QrCode className="h-5 w-5 text-primary" />
          Link de Agendamento Público
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">
            Compartilhe este link com seus clientes para agendamentos online:
          </p>
          <div className="flex items-center gap-2 p-3 bg-background rounded-lg border border-border/50">
            <Link2 className="h-4 w-4 text-primary flex-shrink-0" />
            <code className="text-xs flex-1 overflow-x-auto">
              {bookingLink}
            </code>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={copyLink} className="w-full gap-2">
            <Copy className="h-4 w-4" />
            Copiar Link
          </Button>
          
          <Button variant="outline" onClick={shareLink} className="w-full gap-2">
            <Share2 className="h-4 w-4" />
            Compartilhar
          </Button>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="default" className="w-full gap-2">
              <QrCode className="h-4 w-4" />
              Ver QR Code
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-center">QR Code de Agendamento</DialogTitle>
            </DialogHeader>
            
            <motion.div
              className="space-y-6 py-4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex justify-center">
                <div
                  ref={qrRef}
                  className="p-6 bg-white rounded-2xl shadow-lg border-4 border-primary/20"
                >
                  <QRCodeSVG
                    value={bookingLink}
                    size={256}
                    level="H"
                    includeMargin={false}
                    fgColor="#7c3aed"
                  />
                </div>
              </div>

              <div className="text-center space-y-2">
                <p className="text-sm font-medium">
                  Aponte a câmera do celular para agendar
                </p>
                <p className="text-xs text-muted-foreground">
                  Os clientes podem escanear este código para acessar sua página de agendamentos
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={downloadQRCode}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Baixar PNG
                </Button>
                <Button
                  variant="default"
                  onClick={copyLink}
                  className="gap-2"
                >
                  <Copy className="h-4 w-4" />
                  Copiar Link
                </Button>
              </div>

              <div className="text-xs text-center text-muted-foreground bg-muted/50 p-3 rounded-lg">
                💡 <strong>Dica:</strong> Imprima este QR Code e coloque no seu estabelecimento
                para que clientes possam agendar facilmente!
              </div>
            </motion.div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default BookingQRCode;