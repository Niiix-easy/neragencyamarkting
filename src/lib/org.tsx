import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { moduleAllowed, type Overrides } from "./access";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type OrgSummary = { id: string; name: string; role: AppRole; clientId: string | null; permissions?: Overrides };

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
  canInOrg: (id: string, area: Area) => boolean;
  refetch: () => void;
  loading: boolean;
};

export type Area = "crm" | "finance" | "finance.write" | "team" | "audit" | "plans.write" | "clients" | "clients.write" | "goals" | "goals.write" | "ops" | "approve" | "clients.admin" | "portal";

const ADMIN: AppRole[] = ["Super Admin", "Administrador"];

/** Mirrors the database policies so the menu only shows what the user can actually open. */
export function roleCan(role: AppRole | null, superAdmin: boolean, area: Area, permissions: Overrides = {}): boolean {
  if (area === "clients" || area === "clients.write") return moduleAllowed(role, superAdmin, "clients", area === "clients.write", permissions);
  if (area === "finance" || area === "finance.write") return moduleAllowed(role, superAdmin, "finance", area === "finance.write", permissions);
  if (area === "goals" || area === "goals.write") return moduleAllowed(role, superAdmin, "goals", area === "goals.write", permissions);
  if (superAdmin) return true;
  if (!role) return false;
  switch (area) {
    case "portal":
      return role === "Cliente";
    case "crm":
    case "ops":
      return role !== "Cliente";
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
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["me"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const user = u.user;
      if (!user) throw new Error("no user");
      const [{ data: roles }, { data: members }, { data: profile }, permissionsResult] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id),
        supabase.from("organization_members").select("organization_id, role, client_id").eq("user_id", user.id),
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        supabase.from("member_permissions").select("organization_id,module,access").eq("user_id", user.id),
      ]);
      if (permissionsResult.error) throw permissionsResult.error;
      const isSuperAdmin = (roles ?? []).some((r) => r.role === "Super Admin");
      const { data: orgRows } = await supabase.from("organizations").select("id, name").order("name");
      const orgs: OrgSummary[] = (orgRows ?? []).map((o) => {
        const m = (members ?? []).find((x) => x.organization_id === o.id);
        const permissions: Overrides = {};
        for (const p of permissionsResult.data) {
          if (p.organization_id !== o.id) continue;
          if ((p.module === "clients" || p.module === "finance" || p.module === "goals") && (p.access === "none" || p.access === "read" || p.access === "write")) permissions[p.module] = p.access;
        }
        return { id: o.id, name: o.name, role: isSuperAdmin ? "Super Admin" : (m?.role ?? "Operação"), clientId: m?.client_id ?? null, permissions };
      });
      return { userId: user.id, email: user.email ?? "", fullName: profile?.full_name ?? user.email ?? "", isSuperAdmin, orgs };
    },
  });
  const accessSignature = JSON.stringify(q.data?.orgs.map(o => [o.id, o.role, o.permissions]));
  useEffect(() => {
    void qc.cancelQueries({ predicate: query => query.queryKey[0] !== "me" });
    qc.removeQueries({ predicate: query => query.queryKey[0] !== "me" });
  }, [accessSignature, qc]);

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
      can: (a) => roleCan(role, isSuperAdmin, a, org?.permissions),
      canInOrg: (id, a) => { const unit = orgs.find(u => u.id === id); return roleCan(unit?.role ?? null, isSuperAdmin, a, unit?.permissions); },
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
