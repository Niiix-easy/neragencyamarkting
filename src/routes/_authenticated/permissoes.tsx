import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOrg } from "@/lib/org";
import { useOrgTable } from "@/lib/db";
import { moduleAllowed, type Module } from "@/lib/access";
import { PageHeader } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/permissoes")({
  head: () => ({ meta: [{ title: "Permissões por usuário — NER AGENCY OS" }, { name: "description", content: "Defina acesso de consulta ou edição a clientes, lançamentos e metas por usuário e unidade." }, { property: "og:title", content: "Permissões por usuário — NER AGENCY OS" }, { property: "og:description", content: "Controle de acesso por usuário e unidade, administrado com segurança." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const modules: { id: Module; name: string }[] = [{ id: "clients", name: "Clientes" }, { id: "finance", name: "Lançamentos e finanças" }, { id: "goals", name: "Metas" }];
function Page() {
  const o = useOrg();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const permissions = useOrgTable("member_permissions", o.org?.id, "module");
  const members = useQuery({ queryKey: ["members", o.org?.id], enabled: Boolean(o.org) && o.can("team"), queryFn: async () => { if (!o.org) return []; const { data, error } = await supabase.rpc("list_org_members", { _org: o.org.id }); if (error) throw error; return data; } });
  if (!o.can("team")) return <p role="alert">Somente administradores podem definir permissões.</p>;
  const save = async (uid: string, reset = false) => {
    if (!o.org) return;
    setBusy(true);
    try {
      if (reset) {
        const { error } = await supabase.from("member_permissions").delete().eq("organization_id", o.org.id).eq("user_id", uid);
        if (error) throw error;
      } else {
        const values = modules.map(m => { const key = `${uid}-${m.id}`; const current = permissions.data?.find(p => p.user_id === uid && p.module === m.id); return { organization_id: o.org?.id ?? "", user_id: uid, module: m.id, access: draft[key] ?? current?.access ?? "default" }; });
        const defaults = values.filter(v => v.access === "default").map(v => v.module);
        if (defaults.length) { const { error } = await supabase.from("member_permissions").delete().eq("organization_id", o.org.id).eq("user_id", uid).in("module", defaults); if (error) throw error; }
        const overrides = values.filter(v => v.access !== "default");
        if (overrides.length) { const { error } = await supabase.from("member_permissions").upsert(overrides, { onConflict: "organization_id,user_id,module" }); if (error) throw error; }
      }
      setDraft({});
      await qc.invalidateQueries({ queryKey: ["member_permissions"] });
      await qc.invalidateQueries({ queryKey: ["me"] });
      toast.success(reset ? "Permissões do perfil restauradas" : "Permissões salvas");
    } catch { toast.error("Não foi possível salvar as permissões."); } finally { setBusy(false); }
  };
  return <div><PageHeader title="Permissões por usuário" subtitle={o.org?.name ?? ""} actions={<Select value={o.org?.id ?? ""} onValueChange={id => { o.setOrgId(id); setDraft({}); }}><SelectTrigger aria-label="Unidade das permissões" className="w-56"><SelectValue/></SelectTrigger><SelectContent>{o.orgs.filter(u => o.canInOrg(u.id, "team")).map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>}/>
    {members.isError || permissions.isError ? <p role="alert">Não foi possível carregar as permissões.</p> : members.isLoading || permissions.isLoading ? <p role="status">Carregando equipe…</p> : <Table><TableHeader><TableRow><TableHead>Pessoa</TableHead><TableHead>Perfil</TableHead>{modules.map(m => <TableHead key={m.id}>{m.name}</TableHead>)}<TableHead>Ações</TableHead></TableRow></TableHeader><TableBody>{members.data?.map(m => { const uid = m.user_id; const locked = !uid || ["Cliente", "Administrador", "Super Admin"].includes(m.role); return <TableRow key={`${uid}-${m.email}`}><TableCell className="min-w-48"><p>{m.full_name ?? "—"}</p><p className="text-xs text-muted-foreground">{m.email}</p></TableCell><TableCell>{m.role}</TableCell>{modules.map(module => { const current = permissions.data?.find(p => p.user_id === uid && p.module === module.id); const key = `${uid}-${module.id}`; const defaultAccess = moduleAllowed(m.role, false, module.id, true) ? "Consulta e edição" : moduleAllowed(m.role, false, module.id, false) ? "Consulta" : "Bloqueado"; return <TableCell key={module.id}>{locked ? <span className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldCheck className="size-4"/>{m.pending ? "Aguardando cadastro" : m.role === "Cliente" ? "Somente área própria" : "Administrador"}</span> : <Select value={draft[key] ?? current?.access ?? "default"} onValueChange={v => setDraft(d => ({ ...d, [key]: v }))} disabled={busy}><SelectTrigger aria-label={`${module.name} de ${m.email}`} className="w-52"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="default">Perfil · {defaultAccess}</SelectItem><SelectItem value="none">Bloqueado</SelectItem><SelectItem value="read">Consulta</SelectItem><SelectItem value="write">Consulta e edição</SelectItem></SelectContent></Select>}</TableCell>; })}<TableCell>{!locked && uid && <div className="flex gap-1"><Button size="icon" variant="outline" aria-label={`Salvar permissões de ${m.email}`} title="Salvar permissões" disabled={busy} onClick={() => void save(uid)}><Save/></Button><Button size="icon" variant="ghost" aria-label={`Restaurar perfil de ${m.email}`} title="Restaurar permissões do perfil" disabled={busy} onClick={() => void save(uid, true)}><RotateCcw/></Button></div>}</TableCell></TableRow>; })}</TableBody></Table>}
  </div>;
}