export type Module = "clients" | "finance" | "goals";
export type Access = "none" | "read" | "write";
export type Overrides = Partial<Record<Module, Access>>;
export function moduleAllowed(role: string | null, superAdmin: boolean, module: Module, write: boolean, overrides: Overrides = {}) {
  if (superAdmin || role === "Super Admin" || role === "Administrador") return true;
  if (!role || role === "Cliente") return false;
  const override = overrides[module];
  if (override) return override === "write" || (override === "read" && !write);
  if (module === "clients") return true;
  if (module === "goals") return !write;
  return write ? role === "Financeiro" : ["Financeiro", "Comercial"].includes(role);
}