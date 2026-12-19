export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          organization_id: string | null
          resource: string
          resource_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          resource: string
          resource_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string | null
          resource?: string
          resource_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      briefings: {
        Row: {
          audience: string | null
          channels: string | null
          created_at: string
          due_date: string | null
          id: string
          lead_id: string | null
          objective: string | null
          organization_id: string
          project_id: string | null
          references_text: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string | null
          channels?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          lead_id?: string | null
          objective?: string | null
          organization_id: string
          project_id?: string | null
          references_text?: string | null
          status?: string
          title: string
        }
        Update: {
          audience?: string | null
          channels?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          lead_id?: string | null
          objective?: string | null
          organization_id?: string
          project_id?: string | null
          references_text?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "briefings_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "briefings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          category: string | null
          contact_name: string | null
          contact_role: string | null
          created_at: string
          document: string | null
          email: string | null
          health: string | null
          id: string
          legal_name: string | null
          manager: string | null
          mrr: number
          name: string
          organization_id: string
          phone: string | null
          segment: string | null
          status: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          contact_name?: string | null
          contact_role?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          health?: string | null
          id?: string
          legal_name?: string | null
          manager?: string | null
          mrr?: number
          name: string
          organization_id: string
          phone?: string | null
          segment?: string | null
          status?: string
          website?: string | null
        }
        Update: {
          category?: string | null
          contact_name?: string | null
          contact_role?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          health?: string | null
          id?: string
          legal_name?: string | null
          manager?: string | null
          mrr?: number
          name?: string
          organization_id?: string
          phone?: string | null
          segment?: string | null
          status?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_plans: {
        Row: {
          category: string | null
          code: string
          deliverables: NonNullable<Json>
          id: string
          is_active: boolean
          limits: NonNullable<Json>
          name: string
          recurrence: string | null
          recurring_price: number
          service_template_type: string | null
          setup_price: number
          target_audience: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          code: string
          deliverables?: NonNullable<Json>
          id?: string
          is_active?: boolean
          limits?: NonNullable<Json>
          name: string
          recurrence?: string | null
          recurring_price?: number
          service_template_type?: string | null
          setup_price?: number
          target_audience?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          code?: string
          deliverables?: NonNullable<Json>
          id?: string
          is_active?: boolean
          limits?: NonNullable<Json>
          name?: string
          recurrence?: string | null
          recurring_price?: number
          service_template_type?: string | null
          setup_price?: number
          target_audience?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      commissions: {
        Row: {
          base_amount: number
          client_name: string | null
          commission_value: number
          contract_id: string | null
          created_at: string
          id: string
          organization_id: string
          percentage: number
          responsible: string
          status: string
        }
        ComputedFields: never
        Insert: {
          base_amount?: number
          client_name?: string | null
          commission_value?: number
          contract_id?: string | null
          created_at?: string
          id?: string
          organization_id: string
          percentage?: number
          responsible: string
          status?: string
        }
        Update: {
          base_amount?: number
          client_name?: string | null
          commission_value?: number
          contract_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          percentage?: number
          responsible?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          client_id: string | null
          created_at: string
          end_date: string | null
          id: string
          number: string | null
          organization_id: string
          plan_code: string | null
          recurrence: string | null
          recurring_value: number
          service_type: string | null
          setup_value: number
          start_date: string | null
          status: string
          title: string
          value: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          number?: string | null
          organization_id: string
          plan_code?: string | null
          recurrence?: string | null
          recurring_value?: number
          service_type?: string | null
          setup_value?: number
          start_date?: string | null
          status?: string
          title: string
          value?: number
        }
        Update: {
          client_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          number?: string | null
          organization_id?: string
          plan_code?: string | null
          recurrence?: string | null
          recurring_value?: number
          service_type?: string | null
          setup_value?: number
          start_date?: string | null
          status?: string
          title?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "contracts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          kind: string | null
          lead_id: string | null
          link: string | null
          organization_id: string
          project_id: string | null
          responsible: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          kind?: string | null
          lead_id?: string | null
          link?: string | null
          organization_id: string
          project_id?: string | null
          responsible?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          kind?: string | null
          lead_id?: string | null
          link?: string | null
          organization_id?: string
          project_id?: string | null
          responsible?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_plans: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          due_date: string
          id: string
          organization_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          description: string
          due_date: string
          id?: string
          organization_id: string
          status?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          due_date?: string
          id?: string
          organization_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_plans: {
        Row: {
          costs: number
          id: string
          month: string
          organization_id: string
          revenue: number
        }
        ComputedFields: never
        Insert: {
          costs?: number
          id?: string
          month: string
          organization_id: string
          revenue?: number
        }
        Update: {
          costs?: number
          id?: string
          month?: string
          organization_id?: string
          revenue?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          hot_leads_target: number
          id: string
          month: string
          organization_id: string
          revenue_target: number
          tasks_done_target: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hot_leads_target?: number
          id?: string
          month: string
          organization_id: string
          revenue_target?: number
          tasks_done_target?: number
        }
        Update: {
          created_at?: string
          hot_leads_target?: number
          id?: string
          month?: string
          organization_id?: string
          revenue_target?: number
          tasks_done_target?: number
        }
        Relationships: [
          {
            foreignKeyName: "goals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_notes: {
        Row: {
          author_id: string
          author_name: string | null
          body: string
          created_at: string
          id: string
          lead_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          lead_id: string
          organization_id: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          lead_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          ai_assessed_at: string | null
          ai_assessment: Json | null
          ai_score: number | null
          assigned_user_id: string | null
          company: string | null
          created_at: string
          email: string | null
          estimated_value: number
          id: string
          name: string
          organization_id: string
          phone: string | null
          qualification: Json | null
          qualification_reviewed_at: string | null
          qualification_reviewed_by: string | null
          qualification_status: string
          segment: string | null
          source: string | null
          status: string
          utm_campaign: string | null
        }
        ComputedFields: never
        Insert: {
          ai_assessed_at?: string | null
          ai_assessment?: Json | null
          ai_score?: number | null
          assigned_user_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          estimated_value?: number
          id?: string
          name: string
          organization_id: string
          phone?: string | null
          qualification?: Json | null
          qualification_reviewed_at?: string | null
          qualification_reviewed_by?: string | null
          qualification_status?: string
          segment?: string | null
          source?: string | null
          status?: string
          utm_campaign?: string | null
        }
        Update: {
          ai_assessed_at?: string | null
          ai_assessment?: Json | null
          ai_score?: number | null
          assigned_user_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          estimated_value?: number
          id?: string
          name?: string
          organization_id?: string
          phone?: string | null
          qualification?: Json | null
          qualification_reviewed_at?: string | null
          qualification_reviewed_by?: string | null
          qualification_status?: string
          segment?: string | null
          source?: string | null
          status?: string
          utm_campaign?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_users: {
        Row: {
          client_id: string | null
          email: string
          full_name: string | null
          legacy_id: string
          linked_user_id: string | null
          organization_id: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          email: string
          full_name?: string | null
          legacy_id: string
          linked_user_id?: string | null
          organization_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          client_id?: string | null
          email?: string
          full_name?: string | null
          legacy_id?: string
          linked_user_id?: string | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "legacy_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      member_permissions: {
        Row: {
          access: string
          id: string
          module: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access: string
          id?: string
          module: string
          organization_id: string
          user_id: string
        }
        Update: {
          access?: string
          id?: string
          module?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_permissions_organization_id_user_id_fkey"
            columns: ["organization_id", "user_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "user_id"]
          },
        ]
      }
      opportunities: {
        Row: {
          client_id: string | null
          created_at: string
          expected_close: string | null
          history: NonNullable<Json>
          id: string
          lead_id: string | null
          name: string
          organization_id: string
          probability: number
          responsible: string | null
          stage: string
          value: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          expected_close?: string | null
          history?: NonNullable<Json>
          id?: string
          lead_id?: string | null
          name: string
          organization_id: string
          probability?: number
          responsible?: string | null
          stage?: string
          value?: number
        }
        Update: {
          client_id?: string | null
          created_at?: string
          expected_close?: string | null
          history?: NonNullable<Json>
          id?: string
          lead_id?: string | null
          name?: string
          organization_id?: string
          probability?: number
          responsible?: string | null
          stage?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          client_id: string | null
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "om_client_fk"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          document: string | null
          id: string
          legal_name: string | null
          name: string
          slug: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document?: string | null
          id?: string
          legal_name?: string | null
          name: string
          slug?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          document?: string | null
          id?: string
          legal_name?: string | null
          name?: string
          slug?: string | null
          status?: string
        }
        Relationships: []
      }
      payable_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string | null
          organization_id: string
          paid_at: string
          payable_id: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string | null
          organization_id: string
          paid_at?: string
          payable_id: string
          reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string | null
          organization_id?: string
          paid_at?: string
          payable_id?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payable_payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payable_payments_payable_id_fkey"
            columns: ["payable_id"]
            isOneToOne: false
            referencedRelation: "payables"
            referencedColumns: ["id"]
          },
        ]
      }
      payables: {
        Row: {
          amount: number
          category: string | null
          client_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          organization_id: string
          paid_amount: number
          paid_at: string | null
          status: string
          supplier: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          organization_id: string
          paid_amount?: number
          paid_at?: string | null
          status?: string
          supplier: string
        }
        Update: {
          amount?: number
          category?: string | null
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          organization_id?: string
          paid_amount?: number
          paid_at?: string | null
          status?: string
          supplier?: string
        }
        Relationships: [
          {
            foreignKeyName: "payables_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string | null
          organization_id: string
          paid_at: string
          receivable_id: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string | null
          organization_id: string
          paid_at?: string
          receivable_id: string
          reference?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string | null
          organization_id?: string
          paid_at?: string
          receivable_id?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_receivable_id_fkey"
            columns: ["receivable_id"]
            isOneToOne: false
            referencedRelation: "receivables"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          legacy_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          legacy_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          legacy_id?: string | null
        }
        Relationships: []
      }
      project_goals: {
        Row: {
          created_at: string
          deliverables_target: number
          id: string
          month: string
          organization_id: string
          project_id: string
          tasks_done_target: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deliverables_target?: number
          id?: string
          month: string
          organization_id: string
          project_id: string
          tasks_done_target?: number
        }
        Update: {
          created_at?: string
          deliverables_target?: number
          id?: string
          month?: string
          organization_id?: string
          project_id?: string
          tasks_done_target?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_goals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_goals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget: number
          client_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          lead_id: string | null
          name: string
          organization_id: string
          priority: string
          responsible: string | null
          start_date: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          budget?: number
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          name: string
          organization_id: string
          priority?: string
          responsible?: string | null
          start_date?: string | null
          status?: string
        }
        Update: {
          budget?: number
          client_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          name?: string
          organization_id?: string
          priority?: string
          responsible?: string | null
          start_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          client_id: string | null
          created_at: string
          id: string
          number: string | null
          organization_id: string
          plan_code: string | null
          recurring_value: number
          responsible: string | null
          setup_value: number
          status: string
          title: string
          total_value: number
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          number?: string | null
          organization_id: string
          plan_code?: string | null
          recurring_value?: number
          responsible?: string | null
          setup_value?: number
          status?: string
          title: string
          total_value?: number
          valid_until?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          number?: string | null
          organization_id?: string
          plan_code?: string | null
          recurring_value?: number
          responsible?: string | null
          setup_value?: number
          status?: string
          title?: string
          total_value?: number
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_checks: {
        Row: {
          checked_at: string | null
          created_at: string
          deliverable_id: string | null
          id: string
          lead_id: string | null
          notes: string | null
          organization_id: string
          project_id: string | null
          result: string
          reviewer: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          created_at?: string
          deliverable_id?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          organization_id: string
          project_id?: string | null
          result?: string
          reviewer?: string | null
          title: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          deliverable_id?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          organization_id?: string
          project_id?: string | null
          result?: string
          reviewer?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "qa_checks_deliverable_id_fkey"
            columns: ["deliverable_id"]
            isOneToOne: false
            referencedRelation: "deliverables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qa_checks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qa_checks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qa_checks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      receivables: {
        Row: {
          amount: number
          client_id: string | null
          contract_id: string | null
          created_at: string
          description: string
          due_date: string | null
          id: string
          media_budget: number | null
          organization_id: string
          paid_amount: number
          paid_at: string | null
          payment_method: string | null
          payment_ref: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          client_id?: string | null
          contract_id?: string | null
          created_at?: string
          description: string
          due_date?: string | null
          id?: string
          media_budget?: number | null
          organization_id: string
          paid_amount?: number
          paid_at?: string | null
          payment_method?: string | null
          payment_ref?: string | null
          status?: string
        }
        Update: {
          amount?: number
          client_id?: string | null
          contract_id?: string | null
          created_at?: string
          description?: string
          due_date?: string | null
          id?: string
          media_budget?: number | null
          organization_id?: string
          paid_amount?: number
          paid_at?: string | null
          payment_method?: string | null
          payment_ref?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "receivables_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivables_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivables_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          lead_id: string | null
          organization_id: string
          priority: string
          project_id: string | null
          responsible: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          organization_id: string
          priority?: string
          project_id?: string | null
          responsible?: string | null
          status?: string
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          organization_id?: string
          priority?: string
          project_id?: string | null
          responsible?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          category: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          lead_id: string | null
          organization_id: string
          priority: string
          responsible: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          organization_id: string
          priority?: string
          responsible?: string | null
          status?: string
          title: string
        }
        Update: {
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string | null
          organization_id?: string
          priority?: string
          responsible?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          created_at: string
          description: string | null
          hourly_rate: number
          hours: number
          id: string
          lead_id: string | null
          organization_id: string
          person: string
          project_id: string | null
          task_id: string | null
          work_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hourly_rate?: number
          hours: number
          id?: string
          lead_id?: string | null
          organization_id: string
          person: string
          project_id?: string | null
          task_id?: string | null
          work_date?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hourly_rate?: number
          hours?: number
          id?: string
          lead_id?: string | null
          organization_id?: string
          person?: string
          project_id?: string | null
          task_id?: string | null
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_member_by_email: {
        Args: {
          _client?: string
          _email: string
          _org: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      cancel_invite: {
        Args: { _email: string; _org: string }
        Returns: undefined
      }
      client_of: { Args: { _org: string; _uid: string }; Returns: string }
      create_organization: { Args: { _name: string }; Returns: string }
      has_org_role: {
        Args: {
          _org: string
          _roles: Database["public"]["Enums"]["app_role"][]
          _uid: string
        }
        Returns: boolean
      }
      is_org_member: { Args: { _org: string; _uid: string }; Returns: boolean }
      is_org_staff: { Args: { _org: string; _uid: string }; Returns: boolean }
      is_super_admin: { Args: { _uid: string }; Returns: boolean }
      link_legacy_user: {
        Args: { _email: string; _uid: string }
        Returns: undefined
      }
      list_org_members: {
        Args: { _org: string }
        Returns: {
          client_id: string
          email: string
          full_name: string
          pending: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      module_access: {
        Args: { _module: string; _org: string; _write?: boolean }
        Returns: boolean
      }
      org_role: {
        Args: { _org: string; _uid: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      register_financial_entry: {
        Args: {
          _amount: number
          _category?: string
          _client?: string
          _description: string
          _due: string
          _id: string
          _kind: string
          _method?: string
          _org: string
          _paid?: string
          _party?: string
        }
        Returns: string
      }
      unit_goal_progress: {
        Args: { _month: string; _org: string }
        Returns: {
          hot_leads: number
          hot_leads_target: number
          revenue: number
          revenue_target: number
          tasks_done: number
          tasks_done_target: number
        }[]
      }
    }
    Enums: {
      app_role:
        | "Super Admin"
        | "Administrador"
        | "Comercial"
        | "Financeiro"
        | "Gestor de Tráfego"
        | "Operação"
        | "Cliente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "Super Admin",
        "Administrador",
        "Comercial",
        "Financeiro",
        "Gestor de Tráfego",
        "Operação",
        "Cliente",
      ],
    },
  },
} as const
