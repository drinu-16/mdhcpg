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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      department_heads: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          specialty_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          specialty_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          specialty_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "department_heads_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: true
            referencedRelation: "specialties"
            referencedColumns: ["id"]
          },
        ]
      }
      favourites: {
        Row: {
          created_at: string
          doc_type: string
          guideline_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type?: string
          guideline_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          doc_type?: string
          guideline_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_guideline_id_fkey"
            columns: ["guideline_id"]
            isOneToOne: false
            referencedRelation: "guidelines"
            referencedColumns: ["id"]
          },
        ]
      }
      guideline_conversion_ai_access: {
        Row: {
          created_at: string
          id: string
          reason: string
          status: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          reason: string
          status: number
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          status?: number
        }
        Relationships: []
      }
      guideline_registrations: {
        Row: {
          coordinator_emails: string[]
          coordinators: string[]
          cpg_approved_at: string | null
          cpg_approved_by: string | null
          created_at: string
          department_ids: string[]
          developer_emails: string[]
          developers: string[]
          draft_changes_at: string | null
          draft_changes_by: string | null
          draft_changes_note: string | null
          draft_cpg_approved_at: string | null
          draft_cpg_approved_by: string | null
          draft_file_name: string | null
          draft_file_path: string | null
          draft_hod_approved_at: string | null
          draft_hod_approved_by: string | null
          draft_sent_at: string | null
          draft_version: number
          final_file_name: string | null
          final_file_path: string | null
          final_hod_approved_at: string | null
          final_hod_approved_by: string | null
          final_submitted_at: string | null
          final_submitted_by: string | null
          hod_approved_at: string | null
          hod_approved_by: string | null
          id: string
          peer_feedback_at: string | null
          peer_feedback_by: string | null
          peer_feedback_note: string | null
          publication_submitted_at: string | null
          publication_submitted_by: string | null
          status: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coordinator_emails?: string[]
          coordinators?: string[]
          cpg_approved_at?: string | null
          cpg_approved_by?: string | null
          created_at?: string
          department_ids?: string[]
          developer_emails?: string[]
          developers?: string[]
          draft_changes_at?: string | null
          draft_changes_by?: string | null
          draft_changes_note?: string | null
          draft_cpg_approved_at?: string | null
          draft_cpg_approved_by?: string | null
          draft_file_name?: string | null
          draft_file_path?: string | null
          draft_hod_approved_at?: string | null
          draft_hod_approved_by?: string | null
          draft_sent_at?: string | null
          draft_version?: number
          final_file_name?: string | null
          final_file_path?: string | null
          final_hod_approved_at?: string | null
          final_hod_approved_by?: string | null
          final_submitted_at?: string | null
          final_submitted_by?: string | null
          hod_approved_at?: string | null
          hod_approved_by?: string | null
          id?: string
          peer_feedback_at?: string | null
          peer_feedback_by?: string | null
          peer_feedback_note?: string | null
          publication_submitted_at?: string | null
          publication_submitted_by?: string | null
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coordinator_emails?: string[]
          coordinators?: string[]
          cpg_approved_at?: string | null
          cpg_approved_by?: string | null
          created_at?: string
          department_ids?: string[]
          developer_emails?: string[]
          developers?: string[]
          draft_changes_at?: string | null
          draft_changes_by?: string | null
          draft_changes_note?: string | null
          draft_cpg_approved_at?: string | null
          draft_cpg_approved_by?: string | null
          draft_file_name?: string | null
          draft_file_path?: string | null
          draft_hod_approved_at?: string | null
          draft_hod_approved_by?: string | null
          draft_sent_at?: string | null
          draft_version?: number
          final_file_name?: string | null
          final_file_path?: string | null
          final_hod_approved_at?: string | null
          final_hod_approved_by?: string | null
          final_submitted_at?: string | null
          final_submitted_by?: string | null
          hod_approved_at?: string | null
          hod_approved_by?: string | null
          id?: string
          peer_feedback_at?: string | null
          peer_feedback_by?: string | null
          peer_feedback_note?: string | null
          publication_submitted_at?: string | null
          publication_submitted_by?: string | null
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guidelines: {
        Row: {
          coordinators: string | null
          created_at: string
          created_by: string | null
          developers: string | null
          file_path: string
          file_size: number | null
          id: string
          pathway_file_path: string
          pathway_file_size: number | null
          published_on: string | null
          publisher: string | null
          review_date: string | null
          specialty_id: string | null
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
          version: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          coordinators?: string | null
          created_at?: string
          created_by?: string | null
          developers?: string | null
          file_path: string
          file_size?: number | null
          id?: string
          pathway_file_path?: string
          pathway_file_size?: number | null
          published_on?: string | null
          publisher?: string | null
          review_date?: string | null
          specialty_id?: string | null
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          version?: string | null
          year?: number | null
        }
        Update: {
          coordinators?: string | null
          created_at?: string
          created_by?: string | null
          developers?: string | null
          file_path?: string
          file_size?: number | null
          id?: string
          pathway_file_path?: string
          pathway_file_size?: number | null
          published_on?: string | null
          publisher?: string | null
          review_date?: string | null
          specialty_id?: string | null
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          version?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "guidelines_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialties"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          doctor_grade: string | null
          full_name: string | null
          id: string
          profession: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_grade?: string | null
          full_name?: string | null
          id: string
          profession?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_grade?: string | null
          full_name?: string | null
          id?: string
          profession?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      specialties: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_head_of_any: { Args: { _departments: string[] }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
