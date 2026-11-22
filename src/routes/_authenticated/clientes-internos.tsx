import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Mail, Pencil, Phone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, StatusBadge } from "@/components/ner/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOrgTable, type Row } from "@/lib/db";
import { useOrg } from "@/lib/org";

export const Route = createFileRoute("/_authenticated/clientes-internos")({
  head: () => ({ meta: [{ title: "Clientes internos & acesso — NER AGENCY OS" }, { name: "description", content: "Contatos dos clientes da organização e liberação de login próprio no portal." }, { property: "og:title", content: "Clientes internos & acesso — NER AGENCY OS" }, { property: "og:description", content: "Contatos dos clientes da organização e liberação de login próprio no portal." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

type Contact = { id: string; contact_name: string; contact_role: string; email: string; phone: string };

function Page() {
  const { org, can } = useOrg();
  const admin = can("clients.admin");
  const qc = useQueryClient();
  const { data: clients = [] } = useOrgTable("clients", org?.id);
  const members = useQuery({
    queryKey: ["members", org?.id],
    enabled: !!org && admin,
    queryFn: async () => (await supabase.rpc("list_org_members", { _org: org!.id })).data ?? [],
  });
  const [edit, setEdit] = useState<Contact | null>(null);
  const [invite, setInvite] = useState<{ client: Row<"clients">; email: string } | null>(null);

  const saveContact = useMutation({
    mutationFn: async () => {
      const { id, ...rest } = edit!;
      const { error } = await supabase.from("clients").update({ contact_name: rest.contact_name || null, contact_role: rest.contact_role || null, email: rest.email || null, phone: rest.phone || null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Contato salvo"); setEdit(null); qc.invalidateQueries({ queryKey: ["clients"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const grant = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("add_member_by_email", { _org: org!.id, _email: invite!.email, _role: "Cliente", _client: invite!.client.id });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => {
      toast.success(r === "added" ? "Acesso liberado — o cliente já pode entrar" : "Convite registrado — o cliente cria a conta com este e-mail em Entrar › Criar conta");
      setInvite(null); qc.invalidateQueries({ queryKey: ["members"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const revoke = useMutation({
    mutationFn: async (email: string) => { const { error } = await supabase.rpc("cancel_invite", { _org: org!.id, _email: email }); if (error) throw error; },
    onSuccess: () => { toast.success("Convite cancelado"); qc.invalidateQueries({ queryKey: ["members"] }); },
  });

  const logins = (clientId: string) => (members.data ?? []).filter((m) => m.role === "Cliente" && m.client_id === clientId);

  return (
    <div>
      <PageHeader title="Clientes internos & acesso" subtitle={`Contatos dos clientes de ${org?.name ?? ""} e login próprio para cada um acompanhar contratos, cobranças, projetos e chamados.`} />
      {!admin && <p className="mb-4 rounded-lg border bg-card p-3 text-sm text-muted-foreground"><ShieldCheck className="mr-1 inline size-4 text-primary" />A liberação de login é feita pelo Administrador desta organização.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clients.length === 0 && <p className="text-sm text-muted-foreground">Nenhum cliente cadastrado nesta organização.</p>}
        {clients.map((c) => {
          const l = logins(c.id);
          return (
            <article key={c.id} className="rounded-xl border bg-card p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div><h3 className="font-semibold">{c.name}</h3><p className="text-xs text-muted-foreground">{c.segment ?? "—"}</p></div>
                <StatusBadge value={c.status} />
              </div>
              <div className="space-y-1 text-sm">
                <p>{c.contact_name ?? <span className="text-muted-foreground">Sem contato principal</span>}{c.contact_role && <span className="text-muted-foreground"> · {c.contact_role}</span>}</p>
                <p className="flex items-center gap-1.5 text-muted-foreground"><Mail className="size-3.5" />{c.email ?? "—"}</p>
                <p className="flex items-center gap-1.5 text-muted-foreground"><Phone className="size-3.5" />{c.phone ?? "—"}</p>
              </div>
              {admin && (
                <div className="mt-3 border-t pt-3">
                  <p className="mb-1 text-xs font-semibold uppercase text-primary">Login no portal</p>
                  {l.length === 0 && <p className="text-xs text-muted-foreground">Nenhum acesso liberado.</p>}
                  {l.map((m) => (
                    <div key={m.email ?? ""} className="flex items-center justify-between text-xs">
                      <span>{m.email} {m.pending ? <span className="text-warning">(aguardando cadastro)</span> : <span className="text-success">(ativo)</span>}</span>
                      {m.pending && <button type="button" className="text-destructive hover:underline" onClick={() => revoke.mutate(m.email ?? "")}>cancelar</button>}
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEdit({ id: c.id, contact_name: c.contact_name ?? "", contact_role: c.contact_role ?? "", email: c.email ?? "", phone: c.phone ?? "" })}><Pencil /> Contato</Button>
                {admin && <Button size="sm" variant="outline" onClick={() => setInvite({ client: c, email: c.email ?? "" })}><KeyRound /> Liberar login</Button>}
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Contato do cliente</DialogTitle></DialogHeader>
          {edit && <form id="ct" onSubmit={(e) => { e.preventDefault(); saveContact.mutate(); }} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="ct-n">Nome</Label><Input id="ct-n" value={edit.contact_name} onChange={(e) => setEdit({ ...edit, contact_name: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="ct-r">Cargo</Label><Input id="ct-r" value={edit.contact_role} onChange={(e) => setEdit({ ...edit, contact_role: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="ct-e">E-mail</Label><Input id="ct-e" type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="ct-p">Telefone</Label><Input id="ct-p" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></div>
          </form>}
          <DialogFooter><Button form="ct" type="submit" variant="brand" disabled={saveContact.isPending}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!invite} onOpenChange={(v) => !v && setInvite(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Liberar login para {invite?.client.name}</DialogTitle></DialogHeader>
          {invite && <form id="inv" onSubmit={(e) => { e.preventDefault(); grant.mutate(); }} className="space-y-3">
            <p className="text-sm text-muted-foreground">O cliente entra com este e-mail e vê apenas os próprios contratos, cobranças, projetos e chamados.</p>
            <div className="space-y-1"><Label htmlFor="inv-e">E-mail de acesso</Label><Input id="inv-e" type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /></div>
          </form>}
          <DialogFooter><Button form="inv" type="submit" variant="brand" disabled={grant.isPending}>Liberar acesso</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
