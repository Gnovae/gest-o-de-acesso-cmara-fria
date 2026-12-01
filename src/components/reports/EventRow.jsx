import PrivateImage from "@/components/PrivateImage";
import { fmtDateTime } from "@/lib/format";

export default function EventRow({ event, person, device }) {
  return (
    <div className="rounded-xl border bg-card p-3 sm:p-4 flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-[220px]">
        <PrivateImage uri={person?.photo_uri} alt={person?.name} className="h-12 w-12 rounded-full" />
        <div className="min-w-0">
          <p className="font-medium truncate">{person ? person.name : "Pessoa não identificada no cadastro"}</p>
          <p className="text-xs text-muted-foreground">{person?.cpf ? `CPF ${person.cpf}` : (event.enrollid != null ? `ID ${event.enrollid}` : "Sem identificação")}</p>
        </div>
      </div>
      <div className="flex-1 min-w-[180px] text-sm">
        <p>{event.store || "Sem loja"}</p>
        <p className="text-xs text-muted-foreground">{[device?.name || event.device_sn, event.door].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="text-sm sm:text-right min-w-[150px]">
        <p>{fmtDateTime(event.event_time)}</p>
        {event.event_code != null && <p className="text-xs text-muted-foreground">Código de evento {event.event_code}</p>}
      </div>
      {event.event_image_uri && (
        <div className="text-center">
          <PrivateImage uri={event.event_image_uri} alt="Imagem do evento" className="h-12 w-12 rounded-lg" />
          <p className="text-[10px] text-muted-foreground mt-0.5">Imagem do evento</p>
        </div>
      )}
    </div>
  );
}