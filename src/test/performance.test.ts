import { describe, expect, it } from "vitest";
import { unitPerformance } from "@/lib/performance";
import type { Row } from "@/lib/db";

const lead: Row<"leads"> = { id:"lead-1", organization_id:"org-1", name:"Lead", status:"Novo", estimated_value:0, created_at:"2026-10-01", ai_score:80, qualification:null, ai_assessment:null, ai_assessed_at:null, qualification_status:"Pendente", qualification_reviewed_by:null, qualification_reviewed_at:null, email:null, phone:null, company:null, segment:null, source:null, utm_campaign:null, assigned_user_id:null };
const task: Row<"tasks"> = { id:"task-1", organization_id:"org-1", title:"Tarefa", status:"A fazer", priority:"Alta", due_date:"2026-11-01", completed_at:null, created_at:"2026-10-01", project_id:null, lead_id:null, responsible:null, description:null };
describe("unit operational performance", () => {
  it("keeps current hot leads distinct from leads created in the chosen month and excludes other units", () => {
    const result = unitPerformance("org-1", "2026-11", [lead, {...lead,id:"lead-2",ai_score:20,created_at:"2026-11-02"}, {...lead,id:"lead-3",organization_id:"org-2"}], [], "2026-11-22");
    expect(result.hotLeads).toBe(1);
    expect(result.newLeads).toBe(1);
    expect(result.leads).toHaveLength(2);
  });
  it("counts completion in its actual month, includes deadlines in month and never counts other units or cancelled tasks as late", () => {
    const result = unitPerformance("org-1", "2026-11", [], [task, {...task,id:"task-2",due_date:"2026-10-01",status:"Concluído",completed_at:"2026-11-02"}, {...task,id:"task-3",status:"Cancelado"}, {...task,id:"task-4",organization_id:"org-2"}, {...task,id:"task-5",due_date:"2026-12-01"}], "2026-11-22");
    expect(result.tasks).toHaveLength(3);
    expect(result.tasksDone).toBe(1);
    expect(result.lateTasks).toBe(1);
    expect(unitPerformance("org-1", "2026-10", [], [{...task,status:"Concluído",completed_at:"2026-11-02"}], "2026-11-22").tasksDone).toBe(0);
  });
});