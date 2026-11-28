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
      cart_items: {
        Row: {
          color: string
          created_at: string
          id: string
          product_id: string
          quantity: number
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      chart_favorites: {
        Row: {
          chart_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          chart_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          chart_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chart_favorites_chart_id_fkey"
            columns: ["chart_id"]
            isOneToOne: false
            referencedRelation: "charts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_images: {
        Row: { alt_text: string | null; chart_id: string; created_at: string; id: string; image_url: string; sort_order: number; storage_path: string | null }
        Insert: { alt_text?: string | null; chart_id: string; created_at?: string; id?: string; image_url: string; sort_order?: number; storage_path?: string | null }
        Update: { alt_text?: string | null; chart_id?: string; created_at?: string; id?: string; image_url?: string; sort_order?: number; storage_path?: string | null }
        Relationships: [{ foreignKeyName: "chart_images_chart_id_fkey"; columns: ["chart_id"]; isOneToOne: false; referencedRelation: "charts"; referencedColumns: ["id"] }]
      }
      charts: {
        Row: {
          ai_notes: string | null
          author: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string
          instructions: Json | null
          is_published: boolean
          level: Database["public"]["Enums"]["skill_level"]
          materials: Json | null
          pdf_storage_path: string | null
          pdf_url: string | null
          slug: string
          source: string | null
          symbols: Json | null
          theme: string
          title: string
          tutorial_media_id: string | null
          updated_at: string
          video_url: string | null
          view_count: number
        }
        Insert: {
          ai_notes?: string | null
          author?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          instructions?: Json | null
          is_published?: boolean
          level: Database["public"]["Enums"]["skill_level"]
          materials?: Json | null
          pdf_storage_path?: string | null
          pdf_url?: string | null
          slug: string
          source?: string | null
          symbols?: Json | null
          theme: string
          title: string
          tutorial_media_id?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Update: {
          ai_notes?: string | null
          author?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          instructions?: Json | null
          is_published?: boolean
          level?: Database["public"]["Enums"]["skill_level"]
          materials?: Json | null
          pdf_storage_path?: string | null
          pdf_url?: string | null
          slug?: string
          source?: string | null
          symbols?: Json | null
          theme?: string
          title?: string
          tutorial_media_id?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Relationships: [{ foreignKeyName: "charts_tutorial_media_id_fkey"; columns: ["tutorial_media_id"]; isOneToOne: false; referencedRelation: "tutorial_media"; referencedColumns: ["id"] }]
      }
      coupon_usages: {
        Row: { code_snapshot: string; created_at: string; discount_amount: number; id: string; order_id: string; promotion_id: string | null; user_id: string | null }
        Insert: { code_snapshot: string; created_at?: string; discount_amount: number; id?: string; order_id: string; promotion_id?: string | null; user_id?: string | null }
        Update: { code_snapshot?: string; created_at?: string; discount_amount?: number; id?: string; order_id?: string; promotion_id?: string | null; user_id?: string | null }
        Relationships: [
          { foreignKeyName: "coupon_usages_order_id_fkey"; columns: ["order_id"]; isOneToOne: true; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "coupon_usages_promotion_id_fkey"; columns: ["promotion_id"]; isOneToOne: false; referencedRelation: "promotions"; referencedColumns: ["id"] },
          { foreignKeyName: "coupon_usages_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
      }
      promotion_categories: {
        Row: { category_id: string; created_at: string; promotion_id: string }
        Insert: { category_id: string; created_at?: string; promotion_id: string }
        Update: { category_id?: string; created_at?: string; promotion_id?: string }
        Relationships: [
          { foreignKeyName: "promotion_categories_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] },
          { foreignKeyName: "promotion_categories_promotion_id_fkey"; columns: ["promotion_id"]; isOneToOne: false; referencedRelation: "promotions"; referencedColumns: ["id"] },
        ]
      }
      promotion_products: {
        Row: { created_at: string; product_id: string; promotion_id: string }
        Insert: { created_at?: string; product_id: string; promotion_id: string }
        Update: { created_at?: string; product_id?: string; promotion_id?: string }
        Relationships: [
          { foreignKeyName: "promotion_products_product_id_fkey"; columns: ["product_id"]; isOneToOne: false; referencedRelation: "products"; referencedColumns: ["id"] },
          { foreignKeyName: "promotion_products_promotion_id_fkey"; columns: ["promotion_id"]; isOneToOne: false; referencedRelation: "promotions"; referencedColumns: ["id"] },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["chat_role"]
          session_id: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["chat_role"]
          session_id: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["chat_role"]
          session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_visible: boolean
          lesson_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_visible?: boolean
          lesson_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          lesson_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_comments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_favorites: {
        Row: {
          created_at: string
          id: string
          lesson_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_favorites_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_chart_links: {
        Row: { chart_id: string; created_at: string; lesson_id: string }
        Insert: { chart_id: string; created_at?: string; lesson_id: string }
        Update: { chart_id?: string; created_at?: string; lesson_id?: string }
        Relationships: [
          { foreignKeyName: "lesson_chart_links_chart_id_fkey"; columns: ["chart_id"]; isOneToOne: false; referencedRelation: "charts"; referencedColumns: ["id"] },
          { foreignKeyName: "lesson_chart_links_lesson_id_fkey"; columns: ["lesson_id"]; isOneToOne: false; referencedRelation: "lessons"; referencedColumns: ["id"] },
        ]
      }
      tutorial_media: {
        Row: {
          created_at: string
          description: string | null
          duration_seconds: number | null
          id: string
          lesson_id: string | null
          level: Database["public"]["Enums"]["skill_level"]
          publication_status: "DRAFT" | "PUBLISHED" | "HIDDEN"
          source_type: "YOUTUBE" | "SUPABASE"
          storage_key: string | null
          thumbnail_url: string | null
          title: string
          topic: string
          updated_at: string
          video_url: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          id?: string
          lesson_id?: string | null
          level: Database["public"]["Enums"]["skill_level"]
          publication_status?: "DRAFT" | "PUBLISHED" | "HIDDEN"
          source_type: "YOUTUBE" | "SUPABASE"
          storage_key?: string | null
          thumbnail_url?: string | null
          title: string
          topic: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          id?: string
          lesson_id?: string | null
          level?: Database["public"]["Enums"]["skill_level"]
          publication_status?: "DRAFT" | "PUBLISHED" | "HIDDEN"
          source_type?: "YOUTUBE" | "SUPABASE"
          storage_key?: string | null
          thumbnail_url?: string | null
          title?: string
          topic?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: [
          { foreignKeyName: "tutorial_media_lesson_id_fkey"; columns: ["lesson_id"]; isOneToOne: false; referencedRelation: "lessons"; referencedColumns: ["id"] },
        ]
      }
      lessons: {
        Row: {
          content: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          level: Database["public"]["Enums"]["skill_level"]
          materials: Json | null
          publication_status: "DRAFT" | "PUBLISHED" | "HIDDEN"
          slug: string
          steps: Json
          thumbnail_url: string | null
          title: string
          topic: string | null
          updated_at: string
          video_url: string | null
          view_count: number
        }
        Insert: {
          content?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          level: Database["public"]["Enums"]["skill_level"]
          materials?: Json | null
          publication_status?: "DRAFT" | "PUBLISHED" | "HIDDEN"
          slug: string
          steps?: Json
          thumbnail_url?: string | null
          title: string
          topic?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Update: {
          content?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          level?: Database["public"]["Enums"]["skill_level"]
          materials?: Json | null
          publication_status?: "DRAFT" | "PUBLISHED" | "HIDDEN"
          slug?: string
          steps?: Json
          thumbnail_url?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number
        }
        Relationships: []
      }
      order_items: {
        Row: {
          color: string
          id: string
          order_id: string
          product_id: string | null
          product_image_snapshot: string | null
          product_name_snapshot: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        Insert: {
          color?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_snapshot: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        Update: {
          color?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_snapshot?: string
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          discount_amount: number
          id: string
          note: string | null
          order_code: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          promotion_code_snapshot: string | null
          promotion_id: string | null
          recipient_name: string
          recipient_phone: string
          shipping_address: string
          shipping_fee: number
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total_amount: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          discount_amount?: number
          id?: string
          note?: string | null
          order_code: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          promotion_code_snapshot?: string | null
          promotion_id?: string | null
          recipient_name: string
          recipient_phone: string
          shipping_address: string
          shipping_fee?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total_amount: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          discount_amount?: number
          id?: string
          note?: string | null
          order_code?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          promotion_code_snapshot?: string | null
          promotion_id?: string | null
          recipient_name?: string
          recipient_phone?: string
          shipping_address?: string
          shipping_fee?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total_amount?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          id: string
          order_id: string
          event_type: "ORDER" | "PAYMENT"
          previous_status: string | null
          new_status: string
          changed_by: string | null
          note: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          event_type: "ORDER" | "PAYMENT"
          previous_status?: string | null
          new_status: string
          changed_by?: string | null
          note?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          event_type?: "ORDER" | "PAYMENT"
          previous_status?: string | null
          new_status?: string
          changed_by?: string | null
          note?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "order_status_history_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
          { foreignKeyName: "order_status_history_changed_by_fkey"; columns: ["changed_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
      }
      product_reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          is_visible: boolean
          product_id: string
          rating: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          is_visible?: boolean
          product_id: string
          rating: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          is_visible?: boolean
          product_id?: string
          rating?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string
          colors: Json
          created_at: string
          description: string | null
          id: string
          images: Json
          is_active: boolean
          is_featured: boolean
          is_new: boolean
          material: string | null
          name: string
          original_price: number | null
          price: number
          slug: string
          stock: number
          updated_at: string
        }
        Insert: {
          category_id: string
          colors?: Json
          created_at?: string
          description?: string | null
          id?: string
          images?: Json
          is_active?: boolean
          is_featured?: boolean
          is_new?: boolean
          material?: string | null
          name: string
          original_price?: number | null
          price: number
          slug: string
          stock?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          colors?: Json
          created_at?: string
          description?: string | null
          id?: string
          images?: Json
          is_active?: boolean
          is_featured?: boolean
          is_new?: boolean
          material?: string | null
          name?: string
          original_price?: number | null
          price?: number
          slug?: string
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      product_attribute_options: {
        Row: {
          created_at: string
          hex_code: string | null
          id: string
          is_active: boolean
          name: string
          option_type: "COLOR" | "MATERIAL"
          sort_order: number
        }
        Insert: {
          created_at?: string
          hex_code?: string | null
          id?: string
          is_active?: boolean
          name: string
          option_type: "COLOR" | "MATERIAL"
          sort_order?: number
        }
        Update: {
          created_at?: string
          hex_code?: string | null
          id?: string
          is_active?: boolean
          name?: string
          option_type?: "COLOR" | "MATERIAL"
          sort_order?: number
        }
        Relationships: []
      }
      promotions: {
        Row: {
          application_scope: "ALL" | "CATEGORIES" | "PRODUCTS"
          code: string
          created_at: string
          description: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          ends_at: string
          id: string
          is_active: boolean
          maximum_discount_amount: number | null
          minimum_order_amount: number
          name: string
          per_customer_limit: number | null
          starts_at: string
          updated_at: string
          usage_count: number
          usage_limit: number | null
        }
        Insert: {
          application_scope?: "ALL" | "CATEGORIES" | "PRODUCTS"
          code: string
          created_at?: string
          description?: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          ends_at: string
          id?: string
          is_active?: boolean
          maximum_discount_amount?: number | null
          minimum_order_amount?: number
          name: string
          per_customer_limit?: number | null
          starts_at: string
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Update: {
          application_scope?: "ALL" | "CATEGORIES" | "PRODUCTS"
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          maximum_discount_amount?: number | null
          minimum_order_amount?: number
          name?: string
          per_customer_limit?: number | null
          starts_at?: string
          updated_at?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          default_address: string | null
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          default_address?: string | null
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          default_address?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dashboard_analytics: {
        Args: {
          p_actor_id: string
          p_start_at: string
          p_end_at: string
          p_previous_start_at: string
          p_previous_end_at: string
          p_bucket: string
          p_top_n?: number
        }
        Returns: Json
      }
      admin_save_coupon: {
        Args: {
          p_actor_id: string
          p_application_scope: string
          p_category_ids: string[]
          p_code: string
          p_coupon_id: string | null
          p_description: string | null
          p_discount_type: Database["public"]["Enums"]["discount_type"]
          p_discount_value: number
          p_ends_at: string
          p_is_active: boolean
          p_maximum_discount_amount: number | null
          p_minimum_order_amount: number
          p_name: string
          p_per_customer_limit: number | null
          p_product_ids: string[]
          p_starts_at: string
          p_usage_limit: number | null
        }
        Returns: string
      }
      place_cod_order_with_coupon: {
        Args: { p_coupon_code: string | null; p_note: string | null; p_order_code: string; p_recipient_name: string; p_recipient_phone: string; p_shipping_address: string; p_user_id: string }
        Returns: { order_id: string; order_code: string; subtotal: number; discount_amount: number; total_amount: number }[]
      }
      admin_save_chart: {
        Args: {
          p_ai_notes: string | null
          p_actor_id: string
          p_author: string | null
          p_chart_id: string | null
          p_description: string | null
          p_image_url: string
          p_images: Json
          p_instructions: Json | null
          p_is_published: boolean
          p_lesson_ids: string[]
          p_level: Database["public"]["Enums"]["skill_level"]
          p_materials: Json | null
          p_pdf_storage_path: string | null
          p_pdf_url: string | null
          p_slug: string
          p_source: string | null
          p_symbols: Json | null
          p_theme: string
          p_title: string
          p_tutorial_media_id: string | null
          p_video_url: string | null
        }
        Returns: string
      }
      increment_published_chart_view: { Args: { p_chart_id: string }; Returns: number }
      admin_manage_user_profile: {
        Args: {
          p_user_id: string
          p_actor_id: string
          p_full_name: string
          p_phone: string | null
          p_avatar_url: string | null
          p_default_address: string | null
          p_role: Database["public"]["Enums"]["user_role"]
          p_is_active: boolean
        }
        Returns: boolean
      }
      admin_save_tutorial: {
        Args: {
          p_lesson_id: string | null
          p_actor_id: string
          p_title: string
          p_slug: string
          p_description: string | null
          p_content: string | null
          p_thumbnail_url: string | null
          p_video_url: string | null
          p_level: Database["public"]["Enums"]["skill_level"]
          p_topic: string
          p_materials: Json
          p_steps: Json
          p_status: string
          p_chart_ids: string[]
        }
        Returns: string
      }
      increment_published_lesson_view: {
        Args: { p_lesson_id: string }
        Returns: number
      }
      admin_transition_order_status: {
        Args: { p_order_id: string; p_next_status: Database["public"]["Enums"]["order_status"]; p_actor_id: string }
        Returns: { previous_status: Database["public"]["Enums"]["order_status"]; new_status: Database["public"]["Enums"]["order_status"]; changed: boolean }[]
      }
      customer_transition_order_status: {
        Args: { p_order_id: string; p_next_status: Database["public"]["Enums"]["order_status"]; p_actor_id: string; p_reason: string | null }
        Returns: { previous_status: Database["public"]["Enums"]["order_status"]; new_status: Database["public"]["Enums"]["order_status"]; changed: boolean }[]
      }
      admin_transition_payment_status: {
        Args: { p_order_id: string; p_next_status: Database["public"]["Enums"]["payment_status"]; p_actor_id: string }
        Returns: { previous_status: Database["public"]["Enums"]["payment_status"]; new_status: Database["public"]["Enums"]["payment_status"]; changed: boolean }[]
      }
    }
    Enums: {
      chat_role: "USER" | "ASSISTANT"
      discount_type: "PERCENTAGE" | "FIXED_AMOUNT"
      order_status:
        | "PENDING"
        | "CONFIRMED"
        | "PREPARING"
        | "SHIPPING"
        | "COMPLETED"
        | "CANCELLED"
        | "RETURN_REQUESTED"
        | "RETURNED"
        | "RETURN_REJECTED"
      payment_method: "COD" | "BANK_TRANSFER"
      payment_status: "UNPAID" | "PAID" | "REFUNDED"
      skill_level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
      user_role: "USER" | "ADMIN"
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
      chat_role: ["USER", "ASSISTANT"],
      discount_type: ["PERCENTAGE", "FIXED_AMOUNT"],
      order_status: [
        "PENDING",
        "CONFIRMED",
        "PREPARING",
        "SHIPPING",
        "COMPLETED",
        "CANCELLED",
        "RETURN_REQUESTED",
        "RETURNED",
        "RETURN_REJECTED",
      ],
      payment_method: ["COD", "BANK_TRANSFER"],
      payment_status: ["UNPAID", "PAID", "REFUNDED"],
      skill_level: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
      user_role: ["USER", "ADMIN"],
    },
  },
} as const
