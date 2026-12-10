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
      about_content: {
        Row: {
          description: string
          description_en: string | null
          description_fr: string | null
          id: number
          title: string
          title_en: string | null
          title_fr: string | null
          updated_at: string
        }
        Insert: {
          description?: string
          description_en?: string | null
          description_fr?: string | null
          id?: number
          title?: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Update: {
          description?: string
          description_en?: string | null
          description_fr?: string | null
          id?: number
          title?: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      antiteza_pairs: {
        Row: {
          after_caption: string | null
          after_caption_en: string | null
          after_caption_fr: string | null
          after_image_url: string
          before_caption: string | null
          before_caption_en: string | null
          before_caption_fr: string | null
          before_image_url: string
          created_at: string
          id: string
          sort_order: number
        }
        Insert: {
          after_caption?: string | null
          after_caption_en?: string | null
          after_caption_fr?: string | null
          after_image_url: string
          before_caption?: string | null
          before_caption_en?: string | null
          before_caption_fr?: string | null
          before_image_url: string
          created_at?: string
          id?: string
          sort_order?: number
        }
        Update: {
          after_caption?: string | null
          after_caption_en?: string | null
          after_caption_fr?: string | null
          after_image_url?: string
          before_caption?: string | null
          before_caption_en?: string | null
          before_caption_fr?: string | null
          before_image_url?: string
          created_at?: string
          id?: string
          sort_order?: number
        }
        Relationships: []
      }
      architects: {
        Row: {
          created_at: string
          id: string
          name: string
          personality_id: string | null
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          personality_id?: string | null
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          personality_id?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "architects_personality_id_fkey"
            columns: ["personality_id"]
            isOneToOne: false
            referencedRelation: "heritage_items"
            referencedColumns: ["id"]
          },
        ]
      }
      building_architects: {
        Row: {
          architect_id: string
          building_id: string
        }
        Insert: {
          architect_id: string
          building_id: string
        }
        Update: {
          architect_id?: string
          building_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "building_architects_architect_id_fkey"
            columns: ["architect_id"]
            isOneToOne: false
            referencedRelation: "architects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "building_architects_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["id"]
          },
        ]
      }
      building_images: {
        Row: {
          building_id: string
          caption: string | null
          caption_en: string | null
          caption_fr: string | null
          created_at: string
          id: string
          image_url: string
          sort_order: number
        }
        Insert: {
          building_id: string
          caption?: string | null
          caption_en?: string | null
          caption_fr?: string | null
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number
        }
        Update: {
          building_id?: string
          caption?: string | null
          caption_en?: string | null
          caption_fr?: string | null
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "building_images_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["id"]
          },
        ]
      }
      building_tags: {
        Row: {
          building_id: string
          tag_id: string
        }
        Insert: {
          building_id: string
          tag_id: string
        }
        Update: {
          building_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "building_tags_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "building_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      buildings: {
        Row: {
          address: string | null
          address_en: string | null
          address_fr: string | null
          approximate_location: string | null
          architect: string | null
          cover_image_url: string | null
          created_at: string
          history: string | null
          history_en: string | null
          history_fr: string | null
          id: string
          location: string | null
          name: string
          name_en: string | null
          name_fr: string | null
          qr_code_url: string | null
          short_description: string | null
          short_description_en: string | null
          short_description_fr: string | null
          slug: string
          updated_at: string
          year_built: string | null
        }
        Insert: {
          address?: string | null
          address_en?: string | null
          address_fr?: string | null
          approximate_location?: string | null
          architect?: string | null
          cover_image_url?: string | null
          created_at?: string
          history?: string | null
          history_en?: string | null
          history_fr?: string | null
          id?: string
          location?: string | null
          name: string
          name_en?: string | null
          name_fr?: string | null
          qr_code_url?: string | null
          short_description?: string | null
          short_description_en?: string | null
          short_description_fr?: string | null
          slug: string
          updated_at?: string
          year_built?: string | null
        }
        Update: {
          address?: string | null
          address_en?: string | null
          address_fr?: string | null
          approximate_location?: string | null
          architect?: string | null
          cover_image_url?: string | null
          created_at?: string
          history?: string | null
          history_en?: string | null
          history_fr?: string | null
          id?: string
          location?: string | null
          name?: string
          name_en?: string | null
          name_fr?: string | null
          qr_code_url?: string | null
          short_description?: string | null
          short_description_en?: string | null
          short_description_fr?: string | null
          slug?: string
          updated_at?: string
          year_built?: string | null
        }
        Relationships: []
      }
      heritage_item_images: {
        Row: {
          created_at: string
          heritage_item_id: string
          id: string
          image_url: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          heritage_item_id: string
          id?: string
          image_url: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          heritage_item_id?: string
          id?: string
          image_url?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "heritage_item_images_heritage_item_id_fkey"
            columns: ["heritage_item_id"]
            isOneToOne: false
            referencedRelation: "heritage_items"
            referencedColumns: ["id"]
          },
        ]
      }
      heritage_items: {
        Row: {
          category: Database["public"]["Enums"]["heritage_category"]
          created_at: string
          description: string | null
          description_en: string | null
          description_fr: string | null
          id: string
          image_url: string | null
          slug: string
          sort_order: number
          title: string
          title_en: string | null
          title_fr: string | null
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["heritage_category"]
          created_at?: string
          description?: string | null
          description_en?: string | null
          description_fr?: string | null
          id?: string
          image_url?: string | null
          slug: string
          sort_order?: number
          title: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["heritage_category"]
          created_at?: string
          description?: string | null
          description_en?: string | null
          description_fr?: string | null
          id?: string
          image_url?: string | null
          slug?: string
          sort_order?: number
          title?: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      istoria_content: {
        Row: {
          description: string
          description_en: string | null
          description_fr: string | null
          id: number
          title: string
          title_en: string | null
          title_fr: string | null
          updated_at: string
        }
        Insert: {
          description?: string
          description_en?: string | null
          description_fr?: string | null
          id?: number
          title?: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Update: {
          description?: string
          description_en?: string | null
          description_fr?: string | null
          id?: number
          title?: string
          title_en?: string | null
          title_fr?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      istoria_content_images: {
        Row: {
          created_at: string
          id: string
          image_url: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number
        }
        Relationships: []
      }
      qr_code_exports: {
        Row: {
          building_id: string
          created_at: string
          file_path: string
          file_size: number | null
          file_url: string
          format: string
          id: string
        }
        Insert: {
          building_id: string
          created_at?: string
          file_path: string
          file_size?: number | null
          file_url: string
          format: string
          id?: string
        }
        Update: {
          building_id?: string
          created_at?: string
          file_path?: string
          file_size?: number | null
          file_url?: string
          format?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "qr_code_exports_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "buildings"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          count: number
          key: string
          window_start: string
        }
        Insert: {
          count?: number
          key: string
          window_start?: string
        }
        Update: {
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          created_at: string
          id: string
          name: string
          name_en: string | null
          name_fr: string | null
          photo_url: string | null
          role: string | null
          role_en: string | null
          role_fr: string | null
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_en?: string | null
          name_fr?: string | null
          photo_url?: string | null
          role?: string | null
          role_en?: string | null
          role_fr?: string | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_en?: string | null
          name_fr?: string | null
          photo_url?: string | null
          role?: string | null
          role_en?: string | null
          role_fr?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          name_en: string | null
          name_fr: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_en?: string | null
          name_fr?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_en?: string | null
          name_fr?: string | null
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
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
      merge_architects: {
        Args: { p_from: string; p_into: string }
        Returns: undefined
      }
      set_building_architects: {
        Args: { p_architect_ids: string[]; p_building_id: string }
        Returns: undefined
      }
      set_building_tags: {
        Args: { p_building_id: string; p_tag_ids: string[] }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin"
      heritage_category:
        | "locuri_disparute"
        | "oameni_povesti"
        | "documente_arhiva"
        | "poveste_din_oras"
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
      app_role: ["admin"],
      heritage_category: [
        "locuri_disparute",
        "oameni_povesti",
        "documente_arhiva",
        "poveste_din_oras",
      ],
    },
  },
} as const
