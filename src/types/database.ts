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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          business_id: string | null
          category_id: string | null
          contact_method: Database["public"]["Enums"]["contact_method"] | null
          id: number
          occurred_at: string
          occurred_hour: string | null
          query: string | null
          session_id: string
          type: Database["public"]["Enums"]["analytics_event_type"]
          user_id: string | null
        }
        Insert: {
          business_id?: string | null
          category_id?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method"] | null
          id?: never
          occurred_at?: string
          occurred_hour?: string | null
          query?: string | null
          session_id: string
          type: Database["public"]["Enums"]["analytics_event_type"]
          user_id?: string | null
        }
        Update: {
          business_id?: string | null
          category_id?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method"] | null
          id?: never
          occurred_at?: string
          occurred_hour?: string | null
          query?: string | null
          session_id?: string
          type?: Database["public"]["Enums"]["analytics_event_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      app_errors: {
        Row: {
          avisado: boolean
          created_at: string
          detalle: string | null
          firma: string
          id: number
          mensaje: string
          origen: string
          ruta: string | null
        }
        Insert: {
          avisado?: boolean
          created_at?: string
          detalle?: string | null
          firma: string
          id?: never
          mensaje: string
          origen: string
          ruta?: string | null
        }
        Update: {
          avisado?: boolean
          created_at?: string
          detalle?: string | null
          firma?: string
          id?: never
          mensaje?: string
          origen?: string
          ruta?: string | null
        }
        Relationships: []
      }
      business_hours: {
        Row: {
          business_id: string
          closes_at: string
          created_at: string
          id: string
          opens_at: string
          weekday: number
        }
        Insert: {
          business_id: string
          closes_at: string
          created_at?: string
          id?: string
          opens_at: string
          weekday: number
        }
        Update: {
          business_id?: string
          closes_at?: string
          created_at?: string
          id?: string
          opens_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_hours_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          created_at: string
          role: Database["public"]["Enums"]["business_role"]
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          role?: Database["public"]["Enums"]["business_role"]
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          role?: Database["public"]["Enums"]["business_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          address: string
          category_id: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          facebook: string | null
          id: string
          instagram: string | null
          is_verified: boolean
          latitude: number | null
          location: unknown
          logo_url: string | null
          longitude: number | null
          name: string
          phone: string | null
          search_vector: unknown
          slug: string
          status: Database["public"]["Enums"]["business_status"]
          status_note: string | null
          updated_at: string
          website: string | null
          whatsapp: string | null
        }
        Insert: {
          address: string
          category_id: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_verified?: boolean
          latitude?: number | null
          location?: unknown
          logo_url?: string | null
          longitude?: number | null
          name: string
          phone?: string | null
          search_vector?: unknown
          slug?: string
          status?: Database["public"]["Enums"]["business_status"]
          status_note?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string
          category_id?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_verified?: boolean
          latitude?: number | null
          location?: unknown
          logo_url?: string | null
          longitude?: number | null
          name?: string
          phone?: string | null
          search_vector?: unknown
          slug?: string
          status?: Database["public"]["Enums"]["business_status"]
          status_note?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          position: number
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          business_id: string | null
          created_at: string
          id: string
          note: string | null
          post_id: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reported_by: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
        }
        Insert: {
          business_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          post_id?: string | null
          reason: Database["public"]["Enums"]["report_reason"]
          reported_by?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          business_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          post_id?: string | null
          reason?: Database["public"]["Enums"]["report_reason"]
          reported_by?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          action: Database["public"]["Enums"]["moderation_action"]
          actor_id: string | null
          business_id: string | null
          created_at: string
          id: string
          note: string | null
          post_id: string | null
          report_id: string | null
        }
        Insert: {
          action: Database["public"]["Enums"]["moderation_action"]
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          post_id?: string | null
          report_id?: string | null
        }
        Update: {
          action?: Database["public"]["Enums"]["moderation_action"]
          actor_id?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          post_id?: string | null
          report_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_actions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "content_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_expiry_notices: {
        Row: {
          business_id: string
          kind: string
          period_ends_at: string
          sent_at: string
        }
        Insert: {
          business_id: string
          kind: string
          period_ends_at: string
          sent_at?: string
        }
        Update: {
          business_id?: string
          kind?: string
          period_ends_at?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_expiry_notices_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          granted_at: string
          granted_by: string | null
          note: string | null
          user_id: string
        }
        Insert: {
          granted_at?: string
          granted_by?: string | null
          note?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          body: string | null
          business_id: string
          created_at: string
          created_by: string | null
          duration_minutes: number | null
          ends_at: string | null
          hidden_note: string | null
          id: string
          image_url: string | null
          is_hidden: boolean
          occurs_on: string | null
          product_id: string | null
          schedule: Database["public"]["Enums"]["post_schedule"]
          starts_at: string
          status: Database["public"]["Enums"]["post_status"]
          time_start: string | null
          title: string
          type: Database["public"]["Enums"]["post_type"]
          updated_at: string
          weekdays: number[] | null
        }
        Insert: {
          body?: string | null
          business_id: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          ends_at?: string | null
          hidden_note?: string | null
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          occurs_on?: string | null
          product_id?: string | null
          schedule?: Database["public"]["Enums"]["post_schedule"]
          starts_at?: string
          status?: Database["public"]["Enums"]["post_status"]
          time_start?: string | null
          title: string
          type?: Database["public"]["Enums"]["post_type"]
          updated_at?: string
          weekdays?: number[] | null
        }
        Update: {
          body?: string | null
          business_id?: string
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          ends_at?: string | null
          hidden_note?: string | null
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          occurs_on?: string | null
          product_id?: string | null
          schedule?: Database["public"]["Enums"]["post_schedule"]
          starts_at?: string
          status?: Database["public"]["Enums"]["post_status"]
          time_start?: string | null
          title?: string
          type?: Database["public"]["Enums"]["post_type"]
          updated_at?: string
          weekdays?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          category_id: string
          created_at: string
          product_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          product_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          name: string
          previous_price: number | null
          price: number | null
          search_vector: unknown
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          name: string
          previous_price?: number | null
          price?: number | null
          search_vector?: unknown
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          name?: string
          previous_price?: number | null
          price?: number | null
          search_vector?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          id: string
          onboarding_completed_at: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          id: string
          onboarding_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          onboarding_completed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          code: string | null
          conditions: string | null
          created_at: string
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number | null
          post_id: string
          post_type: Database["public"]["Enums"]["post_type"]
          promo_price: number | null
          stock: number | null
          updated_at: string
        }
        Insert: {
          code?: string | null
          conditions?: string | null
          created_at?: string
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number | null
          post_id: string
          post_type?: Database["public"]["Enums"]["post_type"]
          promo_price?: number | null
          stock?: number | null
          updated_at?: string
        }
        Update: {
          code?: string | null
          conditions?: string | null
          created_at?: string
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number | null
          post_id?: string
          post_type?: Database["public"]["Enums"]["post_type"]
          promo_price?: number | null
          stock?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotions_post_id_post_type_fkey"
            columns: ["post_id", "post_type"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id", "type"]
          },
        ]
      }
      subscriptions: {
        Row: {
          amount: number
          business_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          note: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          plan: Database["public"]["Enums"]["business_plan"]
          starts_at: string
          void_note: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount: number
          business_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          note?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          plan?: Database["public"]["Enums"]["business_plan"]
          starts_at: string
          void_note?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          business_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          note?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          plan?: Database["public"]["Enums"]["business_plan"]
          starts_at?: string
          void_note?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_add_subscription: {
        Args: {
          p_amount: number
          p_business_id: string
          p_months: number
          p_note?: string
          p_payment_method: Database["public"]["Enums"]["payment_method"]
        }
        Returns: string
      }
      admin_resolve_report: {
        Args: {
          p_note?: string
          p_report_id: string
          p_status: Database["public"]["Enums"]["report_status"]
        }
        Returns: undefined
      }
      admin_review_business: {
        Args: {
          p_business_id: string
          p_note?: string
          p_status: Database["public"]["Enums"]["business_status"]
        }
        Returns: undefined
      }
      admin_set_business_verified: {
        Args: { p_business_id: string; p_verified: boolean }
        Returns: undefined
      }
      admin_set_post_hidden: {
        Args: { p_hidden: boolean; p_note?: string; p_post_id: string }
        Returns: undefined
      }
      admin_void_subscription: {
        Args: { p_note: string; p_subscription_id: string }
        Returns: undefined
      }
      business_audience_daily: {
        Args: { p_business_id: string; p_days?: number }
        Returns: {
          contactos: number
          dia: string
          personas: number
        }[]
      }
      business_audience_totals: {
        Args: { p_business_id: string; p_days?: number }
        Returns: {
          contactos: number
          contactos_previos: number
          personas: number
          personas_previas: number
        }[]
      }
      business_contact_methods: {
        Args: { p_business_id: string; p_days?: number }
        Returns: {
          metodo: Database["public"]["Enums"]["contact_method"]
          personas: number
        }[]
      }
      business_plan_status: {
        Args: { p_business_id: string }
        Returns: {
          audience_days_limit: number
          plan: Database["public"]["Enums"]["business_plan"]
          posts_limit: number
          posts_used: number
          pro_until: string
          products_limit: number
          products_used: number
          promotions_limit: number
          promotions_used: number
        }[]
      }
      businesses_near: {
        Args: {
          p_lat: number
          p_limit?: number
          p_lng: number
          p_radius_m?: number
        }
        Returns: {
          address: string
          category_id: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          facebook: string | null
          id: string
          instagram: string | null
          is_verified: boolean
          latitude: number | null
          location: unknown
          logo_url: string | null
          longitude: number | null
          name: string
          phone: string | null
          search_vector: unknown
          slug: string
          status: Database["public"]["Enums"]["business_status"]
          status_note: string | null
          updated_at: string
          website: string | null
          whatsapp: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "businesses"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      free_plan_limits: {
        Args: never
        Returns: {
          audience_days: number
          posts: number
          products: number
          promotions: number
        }[]
      }
      generate_business_slug: { Args: { p_name: string }; Returns: string }
      mark_plan_expiry_notice_sent: {
        Args: {
          p_business_id: string
          p_kind: string
          p_period_ends_at: string
        }
        Returns: undefined
      }
      plan_expiry_notices_due: {
        Args: never
        Returns: {
          business_id: string
          business_name: string
          kind: string
          owner_email: string
          owner_name: string
          period_ends_at: string
        }[]
      }
      report_app_error: {
        Args: {
          p_detalle?: string
          p_mensaje: string
          p_origen: string
          p_ruta?: string
        }
        Returns: boolean
      }
      search_businesses: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          address: string
          category_id: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          facebook: string | null
          id: string
          instagram: string | null
          is_verified: boolean
          latitude: number | null
          location: unknown
          logo_url: string | null
          longitude: number | null
          name: string
          phone: string | null
          search_vector: unknown
          slug: string
          status: Database["public"]["Enums"]["business_status"]
          status_note: string | null
          updated_at: string
          website: string | null
          whatsapp: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "businesses"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      search_products: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          name: string
          previous_price: number | null
          price: number | null
          search_vector: unknown
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "products"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      analytics_event_type:
        | "search"
        | "business_view"
        | "category_view"
        | "contact_click"
        | "today_view"
      business_plan: "free" | "pro"
      business_role: "owner" | "manager" | "editor"
      business_status: "pending" | "approved" | "rejected" | "suspended"
      contact_method:
        | "whatsapp"
        | "phone"
        | "directions"
        | "website"
        | "instagram"
        | "facebook"
      discount_type: "percentage" | "fixed" | "price" | "freebie" | "other"
      moderation_action:
        | "business_pending"
        | "business_approved"
        | "business_rejected"
        | "business_suspended"
        | "business_verified"
        | "business_unverified"
        | "post_hidden"
        | "post_restored"
        | "report_accepted"
        | "report_dismissed"
      payment_method: "transfer" | "cash" | "other"
      post_schedule: "range" | "day" | "weekly"
      post_status: "draft" | "published" | "archived"
      post_type: "promotion" | "product" | "announcement" | "event"
      report_reason:
        | "spam"
        | "inappropriate"
        | "misleading"
        | "closed"
        | "other"
      report_status: "pending" | "accepted" | "dismissed"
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
      analytics_event_type: [
        "search",
        "business_view",
        "category_view",
        "contact_click",
        "today_view",
      ],
      business_plan: ["free", "pro"],
      business_role: ["owner", "manager", "editor"],
      business_status: ["pending", "approved", "rejected", "suspended"],
      contact_method: [
        "whatsapp",
        "phone",
        "directions",
        "website",
        "instagram",
        "facebook",
      ],
      discount_type: ["percentage", "fixed", "price", "freebie", "other"],
      moderation_action: [
        "business_pending",
        "business_approved",
        "business_rejected",
        "business_suspended",
        "business_verified",
        "business_unverified",
        "post_hidden",
        "post_restored",
        "report_accepted",
        "report_dismissed",
      ],
      payment_method: ["transfer", "cash", "other"],
      post_schedule: ["range", "day", "weekly"],
      post_status: ["draft", "published", "archived"],
      post_type: ["promotion", "product", "announcement", "event"],
      report_reason: ["spam", "inappropriate", "misleading", "closed", "other"],
      report_status: ["pending", "accepted", "dismissed"],
    },
  },
} as const
