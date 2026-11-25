import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileDown, FileText, Loader2, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/AuthContext";
import { escapeRe, logAudit } from "@/lib/format";
import { exportCsv, exportPdf, toRows } from "@/lib/report-export";
import EventRow from "@/components/reports/EventRow";
import RetentionDialog from "@/components/reports/RetentionDialog";

export const Route = createFileRoute("/_authed/relatorios")({
  ssr: false,
  head: () => ({ meta: [{ title: "Relatórios de acesso · Acesso Câmara Fria" }] }),
  component: ReportsPage,
});

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const SELECT = "h-10 rounded-md border border-input bg-background px-3 text-sm";

async function buildQuery(f) {
  const q = {
    event_time: {
      $gte: new Date(`${f.from}T00:00:00-03:00`).toISOString(),
      $lte: new Date(`${f.to}T23:59:59.999-03:00`).toISOString(),
    },
  };
  if (f.store) q.store = f.store;
  if (f.device) q.device_id = f.device;
  if (f.search.trim()) {
    const found = await base44.entities.Person.filter({ name: { $regex: escapeRe(f.search.trim()), $options: "i" } }, { limit: 200 });
    q.person_id = { $in: found.items.map((p) => p.id) };
  }
  return q;
}

function ReportsPage() {
  const { user } = useAuth();
  const [f, setF] = useState({ from: daysAgo(7), to: today(), search: "", store: "", device: "" });
  const [exporting, setExporting] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await base44.entities.Device.list({ limit: 200 })).items });
  const people = useQuery({ queryKey: ["people-all"], queryFn: async () => (await base44.entities.Person.list({ limit: 1000 })).items });
  const peopleMap = Object.fromEntries((people.data || []).map((p) => [p.id, p]));
  const deviceMap = Object.fromEntries((devices.data || []).map((d) => [d.id, d]));
  const stores = [...new Set((devices.data || []).map((d) => d.store).filter(Boolean))];

  const events = useInfiniteQuery({
    queryKey: ["events", f],
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const q = await buildQuery(f);
      const page = await base44.entities.AccessEvent.filter(q, { sort: "-event_time", limit: 30, cursor: pageParam });
      return { items: page.items, next: page.has_more ? page.next_cursor : undefined };
    },
    getNextPageParam: (last) => last.next,
  });
  const total = useQuery({ queryKey: ["events-count", f], queryFn: async () => base44.entities.AccessEvent.count(await buildQuery(f)) });
  const list = events.data?.pages.flatMap((p) => p.items) || [];

  const doExport = async (kind) => {
    setExporting(true);
    try {
      const q = await buildQuery(f);
      let all = [];
      let cursor;
      do {
        const page = await base44.entities.AccessEvent.filter(q, { sort: "-event_time", limit: 200, cursor });
        all = all.concat(page.items);
        cursor = page.has_more ? page.next_cursor : undefined;
      } while (cursor && all.length < 5000);
      const rows = toRows(all, peopleMap, deviceMap);
      if (kind === "csv") exportCsv(rows);
      else exportPdf(rows, `Período ${f.from} a ${f.to}`);
      await logAudit(base44, "Exportação de relatório", `${kind.toUpperCase()} · ${rows.length} registro(s) · ${f.from} a ${f.to}`);
    } catch (e) {
      toast.error(e.message || "Não foi possível exportar");
    }
    setExporting(false);
  };

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Input type="date" value={f.from} onChange={set("from")} />
        <Input type="date" value={f.to} onChange={set("to")} />
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Nome da pessoa" value={f.search} onChange={set("search")} />
        </div>
        <select className={SELECT} value={f.store} onChange={set("store")}>
          <option value="">Todas as lojas</option>
          {stores.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className={SELECT} value={f.device} onChange={set("device")}>
          <option value="">Todos os equipamentos</option>
          {devices.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground flex-1">{total.data != null ? `${total.data} acesso(s) no filtro` : ""}</p>
        <Button size="sm" variant="secondary" disabled={exporting || !list.length} onClick={() => doExport("csv")}>
          {exporting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FileDown className="h-4 w-4 mr-1.5" />}CSV
        </Button>
        <Button size="sm" variant="secondary" disabled={exporting || !list.length} onClick={() => doExport("pdf")}>
          <FileText className="h-4 w-4 mr-1.5" />PDF
        </Button>
        {user?.role === "admin" && <RetentionDialog />}
      </div>
      {events.isSuccess && list.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <FileText className="h-8 w-8 mx-auto mb-3" />
          <p>Nenhum acesso no período. Os registros aparecem aqui quando o EVO enviar eventos.</p>
        </div>
      )}
      <div className="grid gap-2">
        {list.map((e) => <EventRow key={e.id} event={e} person={peopleMap[e.person_id]} device={deviceMap[e.device_id]} />)}
      </div>
      {events.hasNextPage && (
        <div className="text-center">
          <Button variant="outline" onClick={() => events.fetchNextPage()} disabled={events.isFetchingNextPage}>Carregar mais</Button>
        </div>
      )}
    </section>
  );
}