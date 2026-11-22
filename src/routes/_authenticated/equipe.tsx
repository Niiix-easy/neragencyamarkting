import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/ner/PageHeader";
import { useOrg, type AppRole } from "@/lib/org";
import { useClientOptions } from "@/lib/options";

export const Route = createFileRoute("/_authenticated/equipe")({
  head: () => ({ meta: [{ title: "Usuários & Perfis — NER AGENCY OS" }, { name: "description", content: "Equipe e permissões." }, { property: "og:title", content: "Usuários & Perfis — NER AGENCY OS" }, { property: "og:description", content: "Equipe e permissões." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const ROLES: AppRole[] = ["Administrador", "Comercial", "Financeiro", "Gestor de Tráfego", "Operação", "Cliente"];

function Page() {
  const { org, userId } = useOrg();
  const qc = useQueryClient();
  const clients = useClientOptions();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("Operação");
  const [client, setClient] = useState("");

  const members = useQuery({
    queryKey: ["members", org?.id],
    enabled: !!org,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_org_members", { _org: org!.id });
      if (error) throw error;
      return data ?? [];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("add_member_by_email", { _org: org!.id, _email: email, _role: role, ...(role === "Cliente" ? { _client: client } : {}) });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => {
      toast.success(r === "added" ? "Pessoa adicionada à organização." : "Acesso reservado: será liberado quando a pessoa criar a conta com este e-mail.");
      setEmail("");
      qc.invalidateQueries({ queryKey: ["members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMember = async (uid: string | null, mail: string | null) => {
    if (!confirm("Remover o acesso desta pessoa?")) return;
    const { error } = uid
      ? await supabase.from("organization_members").delete().eq("organization_id", org!.id).eq("user_id", uid)
      : await supabase.rpc("cancel_invite", { _org: org!.id, _email: mail ?? "" });
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["members"] });
  };

  return (
    <div>
      <PageHeader title="Usuários & Perfis" subtitle="Quem acessa esta organização e com qual perfil." />
      <form
        onSubmit={(e) => { e.preventDefault(); add.mutate(); }}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
      >
        <Input type="email" required placeholder="email@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} className="max-w-xs" />
        <select value={role} onChange={(e) => setRole(e.target.value as AppRole)} className="h-9 rounded-md border border-input bg-background px-3 text-sm" aria-label="Perfil">
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        {role === "Cliente" && (
          <select required value={client} onChange={(e) => setClient(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm" aria-label="Cliente">
            <option value="">Selecione o cliente</option>
            {clients.options.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        )}
        <Button type="submit" variant="brand" disabled={add.isPending}><UserPlus /> Adicionar</Button>
      </form>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Pessoa</TableHead><TableHead>Perfil</TableHead><TableHead>Cliente</TableHead><TableHead>Situação</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {(members.data ?? []).map((m) => (
              <TableRow key={(m.user_id ?? "") + m.email}>
                <TableCell><p className="font-medium">{m.full_name ?? "—"}</p><p className="text-xs text-muted-foreground">{m.email}</p></TableCell>
                <TableCell className="font-mono text-xs text-primary">{m.role}</TableCell>
                <TableCell>{clients.label(m.client_id)}</TableCell>
                <TableCell className="text-xs">{m.pending ? <span className="text-warning">Aguardando cadastro</span> : <span className="text-success">Ativo</span>}</TableCell>
                <TableCell className="text-right">
                  {m.user_id !== userId && <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => removeMember(m.user_id, m.email)}><Trash2 className="text-destructive" /></Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
