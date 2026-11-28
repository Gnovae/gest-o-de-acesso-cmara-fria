import { HelpCircle, Wifi, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STATES = {
  online: { icon: Wifi, text: "Online", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  offline: { icon: WifiOff, text: "Offline", cls: "bg-red-500/15 text-red-300 border-red-500/30" },
  unknown: { icon: HelpCircle, text: "Sem informação", cls: "bg-secondary text-muted-foreground" },
};

export default function StatusBadge({ device }) {
  const s = STATES[device.connected === true ? "online" : device.connected === false ? "offline" : "unknown"];
  return (
    <Badge variant="outline" className={s.cls}>
      <s.icon className="h-3 w-3 mr-1" />{s.text}
    </Badge>
  );
}