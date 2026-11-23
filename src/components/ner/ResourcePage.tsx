import { useMemo, useState, type ReactNode } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrg } from "@/lib/org";
import { useOrgTable, useRemove, useSave, type TableName } from "@/lib/db";
import { PageHeader } from "./PageHeader";

export type Field = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "select" | "textarea" | "email";
  options?: { value: string; label: string }[];
  required?: boolean;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Column = { key: string; label: string; render?: (row: any) => ReactNode; className?: string };

type Props = {
  title: string;
  subtitle?: string;
  table: TableName;
  columns: Column[];
  fields: Field[];
  canWrite: boolean;
  defaults?: Record<string, unknown>;
  searchKeys?: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform?: (v: any) => Record<string, unknown>;
  addLabel?: string;
  filterRows?: (rows: Record<string, unknown>[]) => Record<string, unknown>[];
};

export function ResourcePage({ title, subtitle, table, columns, fields, canWrite, defaults = {}, searchKeys = ["name"], transform, addLabel = "Novo", filterRows }: Props) {
  const { org } = useOrg();
  const { data = [], isLoading, error } = useOrgTable(table, org?.id);
  const save = useSave(table);
  const remove = useRemove(table);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editing, setEditing] = useState<Record<string, any> | null>(null);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const filtered = filterRows ? filterRows(data) : data;
    if (!s) return filtered;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return filtered.filter((r: any) => searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(s)));
  }, [data, q, searchKeys, filterRows]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !org) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const v: Record<string, any> = { ...(editing["id"] ? { id: editing["id"] } : { organization_id: org.id, ...defaults }) };
    for (const f of fields) {
      const raw = editing[f.key];
      v[f.key] = f.type === "number" ? Number(raw || 0) : raw === "" ? null : raw;
    }
    await save.mutateAsync(transform ? transform(v) : v);
    setEditing(null);
  };

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={canWrite && <Button variant="brand" onClick={() => setEditing({ ...defaults })}><Plus /> {addLabel}</Button>}
      />
      <div className="mb-4 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => <TableHead key={c.key} className={c.className?.replace("font-mono", "")}>{c.label}</TableHead>)}
              {canWrite && <TableHead className="w-24 text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={columns.length + 1} className="py-10 text-center text-muted-foreground">Carregando…</TableCell></TableRow>}
            {error && <TableRow><TableCell colSpan={columns.length + 1} className="py-10 text-center text-destructive">Sem permissão para ver estes dados.</TableCell></TableRow>}
            {!isLoading && !error && rows.length === 0 && (
              <TableRow><TableCell colSpan={columns.length + 1} className="py-10 text-center text-muted-foreground">Nenhum registro ainda.</TableCell></TableRow>
            )}
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {rows.map((r: any) => (
              <TableRow key={r.id}>
                {columns.map((c) => <TableCell key={c.key} className={c.className}>{c.render ? c.render(r) : (r[c.key] ?? "—")}</TableCell>)}
                {canWrite && (
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setEditing(r)}><Pencil /></Button>
                    <Button size="icon" variant="ghost" aria-label="Excluir" onClick={() => confirm("Excluir este registro?") && remove.mutate(r.id)}><Trash2 className="text-destructive" /></Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editing?.["id"] ? "Editar" : addLabel}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                <Label htmlFor={f.key}>{f.label}</Label>
                {f.type === "select" ? (
                  <select
                    id={f.key}
                    required={f.required}
                    value={editing?.[f.key] ?? ""}
                    onChange={(e) => setEditing((s) => ({ ...s, [f.key]: e.target.value }))}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">—</option>
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "textarea" ? (
                  <Textarea id={f.key} value={editing?.[f.key] ?? ""} onChange={(e) => setEditing((s) => ({ ...s, [f.key]: e.target.value }))} />
                ) : (
                  <Input
                    id={f.key}
                    type={f.type ?? "text"}
                    step={f.type === "number" ? "any" : undefined}
                    required={f.required}
                    value={editing?.[f.key] ?? ""}
                    onChange={(e) => setEditing((s) => ({ ...s, [f.key]: e.target.value }))}
                  />
                )}
              </div>
            ))}
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button type="submit" variant="brand" disabled={save.isPending}>Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));
