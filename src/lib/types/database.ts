export interface Database {
  public: {
    Tables: {
      dining_halls: {
        Row: {
          id: string;
          name: string;
          college: string;
          provider: string;
          provider_cafe_id: string | null;
          source_url: string;
          timezone: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["dining_halls"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["dining_halls"]["Insert"]>;
      };
      menu_items: {
        Row: {
          id: string;
          dining_hall_id: string;
          name: string;
          description: string | null;
          station: string | null;
          dietary_flags: string[] | null;
          external_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["menu_items"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["menu_items"]["Insert"]>;
      };
      menu_instances: {
        Row: {
          id: string;
          menu_item_id: string;
          dining_hall_id: string;
          date: string;
          meal_period: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["menu_instances"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["menu_instances"]["Insert"]>;
      };
      nutrition_facts: {
        Row: {
          id: string;
          menu_item_id: string;
          serving_label: string;
          calories: number | null;
          protein_g: number | null;
          carbs_g: number | null;
          fat_g: number | null;
          fiber_g: number | null;
          sodium_mg: number | null;
          source_type: string;
          source_url: string | null;
          last_updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["nutrition_facts"]["Row"], "id" | "last_updated_at"> & {
          id?: string;
          last_updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["nutrition_facts"]["Insert"]>;
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          default_dining_hall_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          default_dining_hall_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["profiles"]["Insert"], "id">>;
      };
      user_goals: {
        Row: {
          id: string;
          user_id: string;
          calorie_target: number | null;
          protein_g_target: number | null;
          carbs_g_target: number | null;
          fat_g_target: number | null;
          effective_from: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["user_goals"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_goals"]["Insert"]>;
      };
      meal_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["meal_logs"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["meal_logs"]["Insert"]>;
      };
      meal_log_items: {
        Row: {
          id: string;
          meal_log_id: string;
          menu_item_id: string | null;
          meal_period: string;
          item_name: string;
          serving_label: string;
          serving_qty: number;
          calories: number | null;
          protein_g: number | null;
          carbs_g: number | null;
          fat_g: number | null;
          source_type: string;
          logged_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["meal_log_items"]["Row"], "id" | "logged_at"> & {
          id?: string;
          logged_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["meal_log_items"]["Insert"]>;
      };
    };
  };
}
