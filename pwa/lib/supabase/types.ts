// Generated from the live schema (Supabase generate_typescript_types), compacted.
// Regenerate: npx supabase gen types typescript --project-id <ref> > lib/supabase/types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel<C extends string, T extends string> = { foreignKeyName: `${string}_${C}_fkey`; columns: [C]; isOneToOne: false; referencedRelation: T; referencedColumns: ["id"] };

export type Database = {
  __InternalSupabase: { PostgrestVersion: "14.18" };
  public: {
    Tables: {
      bookings: {
        Row: { created_at: string; guests: number; id: string; notes: string | null; slot_id: string; status: Database["public"]["Enums"]["booking_status"]; total_amount: number; updated_at: string; visitor_id: string };
        Insert: { created_at?: string; guests: number; id?: string; notes?: string | null; slot_id: string; status?: Database["public"]["Enums"]["booking_status"]; total_amount?: number; updated_at?: string; visitor_id: string };
        Update: Partial<Database["public"]["Tables"]["bookings"]["Insert"]>;
        Relationships: [Rel<"slot_id", "visit_slots">, Rel<"visitor_id", "profiles">];
      };
      categories: {
        Row: { created_at: string; icon: string | null; id: string; name: string; name_ar: string | null; slug: string; updated_at: string };
        Insert: { created_at?: string; icon?: string | null; id?: string; name: string; name_ar?: string | null; slug?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["categories"]["Insert"]>;
        Relationships: [];
      };
      farmers: {
        Row: { created_at: string; full_name: string; id: string; is_verified: boolean; language: string; link_token: string | null; phone: string | null; telegram_chat_id: number | null; telegram_username: string | null; updated_at: string };
        Insert: { created_at?: string; full_name: string; id?: string; is_verified?: boolean; language?: string; link_token?: string | null; phone?: string | null; telegram_chat_id?: number | null; telegram_username?: string | null; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["farmers"]["Insert"]>;
        Relationships: [];
      };
      farms: {
        Row: { cover_image_url: string | null; created_at: string; description: string | null; farmer_id: string; gallery: string[]; id: string; is_active: boolean; latitude: number | null; location_text: string | null; longitude: number | null; name: string; opening_hours: Json | null; phone: string | null; rating_avg: number; rating_count: number; slug: string | null; updated_at: string };
        Insert: { cover_image_url?: string | null; created_at?: string; description?: string | null; farmer_id: string; gallery?: string[]; id?: string; is_active?: boolean; latitude?: number | null; location_text?: string | null; longitude?: number | null; name: string; opening_hours?: Json | null; phone?: string | null; rating_avg?: number; rating_count?: number; slug?: string | null; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["farms"]["Insert"]>;
        Relationships: [Rel<"farmer_id", "farmers">];
      };
      favorites: {
        Row: { created_at: string; farm_id: string; updated_at: string; visitor_id: string };
        Insert: { created_at?: string; farm_id: string; updated_at?: string; visitor_id: string };
        Update: Partial<Database["public"]["Tables"]["favorites"]["Insert"]>;
        Relationships: [Rel<"farm_id", "farms">, Rel<"visitor_id", "profiles">];
      };
      notifications: {
        Row: { body: string | null; created_at: string; id: string; is_read: boolean; recipient_id: string; recipient_type: Database["public"]["Enums"]["recipient_type"]; title: string; updated_at: string };
        Insert: { body?: string | null; created_at?: string; id?: string; is_read?: boolean; recipient_id: string; recipient_type: Database["public"]["Enums"]["recipient_type"]; title: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      order_items: {
        Row: { created_at: string; id: string; order_id: string; product_id: string; quantity: number; unit_price: number; updated_at: string };
        Insert: { created_at?: string; id?: string; order_id: string; product_id: string; quantity: number; unit_price?: number; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["order_items"]["Insert"]>;
        Relationships: [Rel<"order_id", "orders">, Rel<"product_id", "products">];
      };
      orders: {
        Row: { collected_at: string | null; contact_name: string | null; contact_phone: string | null; created_at: string; farm_id: string; farmer_notified_at: string | null; id: string; notes: string | null; payment_method: Database["public"]["Enums"]["payment_method"]; payment_status: Database["public"]["Enums"]["payment_status"]; pickup_time: string | null; ref: string | null; status: Database["public"]["Enums"]["order_status"]; total_amount: number; updated_at: string; visitor_id: string };
        Insert: { collected_at?: string | null; contact_name?: string | null; contact_phone?: string | null; created_at?: string; farm_id: string; farmer_notified_at?: string | null; id?: string; notes?: string | null; payment_method?: Database["public"]["Enums"]["payment_method"]; payment_status?: Database["public"]["Enums"]["payment_status"]; pickup_time?: string | null; ref?: string | null; status?: Database["public"]["Enums"]["order_status"]; total_amount?: number; updated_at?: string; visitor_id: string };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
        Relationships: [Rel<"farm_id", "farms">, Rel<"visitor_id", "profiles">];
      };
      products: {
        Row: { category_id: string | null; created_at: string; description: string | null; farm_id: string; harvest_date: string | null; id: string; image_url: string | null; is_available: boolean; is_organic: boolean; name: string; name_ar: string | null; price: number; slug: string | null; stock_quantity: number; unit: string; updated_at: string };
        Insert: { category_id?: string | null; created_at?: string; description?: string | null; farm_id: string; harvest_date?: string | null; id?: string; image_url?: string | null; is_available?: boolean; is_organic?: boolean; name: string; name_ar?: string | null; price: number; slug?: string | null; stock_quantity?: number; unit: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [Rel<"category_id", "categories">, Rel<"farm_id", "farms">];
      };
      profiles: {
        Row: { avatar_url: string | null; created_at: string; full_name: string | null; id: string; phone: string | null; preferred_language: string; updated_at: string };
        Insert: { avatar_url?: string | null; created_at?: string; full_name?: string | null; id?: string; phone?: string | null; preferred_language?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      reviews: {
        Row: { comment: string | null; created_at: string; farm_id: string; id: string; rating: number; updated_at: string; visitor_id: string };
        Insert: { comment?: string | null; created_at?: string; farm_id: string; id?: string; rating: number; updated_at?: string; visitor_id: string };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Insert"]>;
        Relationships: [Rel<"farm_id", "farms">, Rel<"visitor_id", "profiles">];
      };
      visit_slots: {
        Row: { capacity: number; created_at: string; end_time: string; farm_id: string; id: string; is_active: boolean; price_per_person: number; start_time: string; updated_at: string };
        Insert: { capacity: number; created_at?: string; end_time: string; farm_id: string; id?: string; is_active?: boolean; price_per_person?: number; start_time: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["visit_slots"]["Insert"]>;
        Relationships: [Rel<"farm_id", "farms">];
      };
      telegram_sessions: {
        Row: { chat_id: number; created_at: string; draft: Json | null; farmer_id: string | null; language: string | null; step: string; updated_at: string };
        Insert: { chat_id: number; created_at?: string; draft?: Json | null; farmer_id?: string | null; language?: string | null; step?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["telegram_sessions"]["Insert"]>;
        Relationships: [Rel<"farmer_id", "farmers">];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      place_order: {
        Args: { p_items: Json; p_notes?: string; p_payment?: Database["public"]["Enums"]["payment_method"]; p_pickup?: string; p_ref?: string; p_name?: string; p_phone?: string };
        Returns: string[];
      };
      is_hub_staff: { Args: Record<string, never>; Returns: boolean };
      hub_mark_ready: { Args: { p_order: string }; Returns: undefined };
      hub_collect: { Args: { p_ref: string; p_method: Database["public"]["Enums"]["payment_method"] }; Returns: number };
    };
    Enums: {
      booking_status: "pending" | "confirmed" | "cancelled" | "completed";
      order_status: "pending" | "confirmed" | "ready" | "completed" | "cancelled";
      payment_method: "cash" | "card" | "online";
      payment_status: "unpaid" | "paid" | "refunded";
      recipient_type: "visitor" | "farmer";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];
