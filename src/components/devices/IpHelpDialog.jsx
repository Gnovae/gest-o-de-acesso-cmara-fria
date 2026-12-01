import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";

const IP_IMAGE = "https://base44.app/api/apps/6b07661667794ab8f6cb4631/files/mp/public/6b07661667794ab8f6cb4631/856397cb9f6681394f475f104f04da0e_ip-terminal.png";

export default function IpHelpDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Como localizar o endereço IP"
        className="text-muted-foreground transition-colors hover:text-primary"
      >
        <HelpCircle className="h-4 w-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Como localizar o endereço IP do terminal?</DialogTitle>
          </DialogHeader>
          <Image
            src={IP_IMAGE}
            alt="Tela do terminal facial com o endereço IP no canto superior direito"
            className="w-full rounded-lg border"
          />
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              O endereço IP fica na parte superior da tela do terminal facial, identificado pela sigla{" "}
              <strong className="text-foreground">IP</strong>.
            </p>
            <p>
              Localize essa informação no equipamento e digite o endereço completo no campo{" "}
              <strong className="text-foreground">Endereço IP do Terminal</strong>.
            </p>
            <p>Confirme se o endereço informado corresponde ao terminal que deseja cadastrar.</p>
          </div>
          <Button type="button" className="w-full" onClick={() => setOpen(false)}>Entendi</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}