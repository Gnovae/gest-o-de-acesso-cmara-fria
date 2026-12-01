import { useState } from "react";
import { Check, ChevronDown, Copy, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const HOST = "nobritech-nobriportal-backend.33gn6t.easypanel.host";
const PORT = "7792";
const SERVER_IMAGE = "https://base44.app/api/apps/6b07661667794ab8f6cb4631/files/mp/public/6b07661667794ab8f6cb4631/96e984338a71ff51056d9c55979de6d4_servidor-terminal.png";

const STEPS = [
  <>No computador que está na mesma rede do aparelho, abra o navegador em <span className="font-mono text-foreground">http://IP-DO-APARELHO/</span> (ex.: http://192.168.1.222/) e entre com o usuário e a senha do painel (padrão: admin / admin).</>,
  <>No menu lateral, abra <span className="text-foreground">Sistema → Dispositivo</span> e role a página até a seção <span className="text-foreground">Rede ⇒ Servidor</span>.</>,
  <>Marque <span className="text-foreground">Req. Servidor</span> e <span className="text-foreground">Dominio</span>. Em <span className="text-foreground">URL</span> cole o endereço do servidor acima e em <span className="text-foreground">Porta</span> informe <span className="text-foreground">7792</span> (WebSocket do Evo, não use 443/HTTPS). Em <span className="text-foreground">Servidor valida</span> deixe <span className="text-foreground">Não</span>.</>,
  <>Role até o final e clique em <span className="text-foreground">Enviar para o dispositivo</span> (não use só “Salvar como JSON”).</>,
  <>Aqui no portal, cadastre o terminal com o <span className="text-foreground">Número de série</span> igual ao <span className="text-foreground">Num. Serie</span> exibido na Home do gerenciador web. Quando a conexão bater, o status fica <span className="text-foreground">Online</span>.</>,
];

export default function ConnectionGuide() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyHost = async () => {
    try {
      await navigator.clipboard.writeText(HOST);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border bg-card">
      <CollapsibleTrigger className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Server className="h-4 w-4 text-primary shrink-0" />
        <span className="flex-1 text-sm font-medium">Como conectar o terminal</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-4 py-4 space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-muted/40 p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">URL do servidor</p>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={copyHost}>
                {copied ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                {copied ? "Copiado" : "Copiar"}
              </Button>
            </div>
            <p className="font-mono text-xs break-all text-foreground">{HOST}</p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground mb-1">Porta</p>
            <p className="font-mono text-sm text-foreground">{PORT}</p>
          </div>
        </div>
        <ol className="space-y-3 text-sm text-muted-foreground">
          {STEPS.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="h-6 w-6 shrink-0 rounded-full bg-primary/15 text-primary grid place-items-center text-xs font-semibold">{i + 1}</span>
              <span className="pt-0.5 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
        <figure className="space-y-2">
          <Image
            src={SERVER_IMAGE}
            alt="Seção Rede ⇒ Servidor no gerenciador web do terminal"
            className="w-full max-w-md rounded-lg border"
          />
          <figcaption className="text-xs text-muted-foreground">Exemplo da seção Rede ⇒ Servidor no gerenciador web do aparelho.</figcaption>
        </figure>
      </CollapsibleContent>
    </Collapsible>
  );
}