import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/AuthContext";
import { escapeRe } from "@/lib/format";
import PersonRow from "@/components/people/PersonRow";
import PersonForm from "@/components/people/PersonForm";

export const Route = createFileRoute("/_authed/pessoas")({
  ssr: false,
  head: () => ({ meta: [{ title: "Pessoas · Acesso Câmara Fria" }] }),
  component: PeoplePage,
});

function PeoplePage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const people = useQuery({
    queryKey: ["people", search],
    queryFn: async () => {
      const opts = { sort: "-created_date", limit: 200 };
      const r = search
        ? await base44.entities.Person.filter({ name: { $regex: escapeRe(search), $options: "i" } }, opts)
        : await base44.entities.Person.list(opts);
      return r.items;
    },
  });
  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await base44.entities.Device.list({ limit: 200 })).items });
  const syncs = useQuery({ queryKey: ["syncs"], queryFn: async () => (await base44.entities.PersonSync.list({ limit: 1000 })).items });

  const openForm = (p) => { setEditing(p); setOpen(true); };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar pessoa" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button onClick={() => openForm(null)}><Plus className="h-4 w-4 mr-2" />Nova pessoa</Button>
      </div>
      {people.data?.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          <Users className="h-8 w-8 mx-auto mb-3" />
          <p>{search ? "Nenhuma pessoa encontrada." : "Nenhuma pessoa ainda. Toque em Nova pessoa e envie uma foto do rosto."}</p>
        </div>
      )}
      <div className="grid gap-3">
        {people.data?.map((p) => (
          <PersonRow key={p.id} person={p} devices={devices.data || []} syncs={syncs.data || []} isAdmin={user?.role === "admin"} onEdit={openForm} />
        ))}
      </div>
      <PersonForm open={open} onOpenChange={setOpen} person={editing} devices={devices.data || []} />
    </section>
  );
}