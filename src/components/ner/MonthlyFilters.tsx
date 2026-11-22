import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function MonthlyFilters(p: { month: string; onMonth: (v: string) => void; unit: string; onUnit: (v: string) => void; units: { id: string; name: string }[] }) {
  return <div className="flex flex-wrap gap-2">
    <Input aria-label="Mês do painel" type="month" className="w-40" value={p.month} onChange={e => { if (e.target.value) p.onMonth(e.target.value); }}/>
    <Select value={p.unit} onValueChange={p.onUnit}><SelectTrigger aria-label="Unidade do painel" className="w-56 max-w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todas as unidades</SelectItem>{p.units.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent></Select>
  </div>;
}