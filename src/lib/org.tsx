import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type OrgSummary = { id: string; name: string; role: AppRole; clientId: string | null };

type OrgCtx = {
  userId: string;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  orgs: OrgSummary[];
  org: OrgSummary | null;
  setOrgId: (id: string) => void;
  role: AppRole | null;
  isClient: boolean;
  can: (area: Area) => boolean;
  refetch: () => void;
  loading: boolean;
};

export type Area = "crm" | "finance" | "finance.write" | "team" | "audit" | "plans.write" | "clients" | "ops" | "approve" | "clients.admin" | "portal";

const FINANCE_READ: AppRole[] = ["Super Admin", "Administrador", "Financeiro", "Comercial"];
const FINANCE_WRITE: AppRole[] = ["Super Admin", "Administrador", "Financeiro"];
const ADMIN: AppRole[] = ["Super Admin", "Administrador"];

/** Mirrors the database policies so the menu only shows what the user can actually open. */
export function roleCan(role: AppRole | null, superAdmin: boolean, area: Area): boolean {
  if (superAdmin) return true;
  if (!role) return false;
  switch (area) {
    case "portal":
      return role === "Cliente";
    case "crm":
    case "clients":
    case "ops":
      return role !== "Cliente";
    case "finance":
      return FINANCE_READ.includes(role);
    case "finance.write":
      return FINANCE_WRITE.includes(role);
    case "team":
    case "audit":
    case "approve":
    case "clients.admin":
      return ADMIN.includes(role);
    case "plans.write":
      return false;
  }
}

const Ctx = createContext<OrgCtx | null>(null);
const KEY = "ner_active_org";

export function OrgProvider({ children }: { children: ReactNode }) {
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const user = u.user;
      if (!user) throw new Error("no user");
      const [{ data: roles }, { data: members }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id),
        supabase.from("organization_members").select("organization_id, role, client_id").eq("user_id", user.id),
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      ]);
      const isSuperAdmin = (roles ?? []).some((r) => r.role === "Super Admin");
      const { data: orgRows } = await supabase.from("organizations").select("id, name").order("name");
      const orgs: OrgSummary[] = (orgRows ?? []).map((o) => {
        const m = (members ?? []).find((x) => x.organization_id === o.id);
        return { id: o.id, name: o.name, role: isSuperAdmin ? "Super Admin" : (m?.role ?? "Operação"), clientId: m?.client_id ?? null };
      });
      return { userId: user.id, email: user.email ?? "", fullName: profile?.full_name ?? user.email ?? "", isSuperAdmin, orgs };
    },
  });

  const [orgId, setOrgIdState] = useState<string | null>(null);
  useEffect(() => {
    setOrgIdState(localStorage.getItem(KEY));
  }, []);
  const setOrgId = (id: string) => {
    localStorage.setItem(KEY, id);
    setOrgIdState(id);
  };

  const value = useMemo<OrgCtx>(() => {
    const d = q.data;
    const orgs = d?.orgs ?? [];
    const org = orgs.find((o) => o.id === orgId) ?? orgs[0] ?? null;
    const role = org?.role ?? null;
    const isSuperAdmin = d?.isSuperAdmin ?? false;
    return {
      userId: d?.userId ?? "",
      email: d?.email ?? "",
      fullName: d?.fullName ?? "",
      isSuperAdmin,
      orgs,
      org,
      setOrgId,
      role,
      isClient: role === "Cliente",
      can: (a) => roleCan(role, isSuperAdmin, a),
      refetch: () => void q.refetch(),
      loading: q.isLoading,
    };
  }, [q.data, q.isLoading, orgId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOrg() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useOrg outside OrgProvider");
  return c;
}
