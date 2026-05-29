export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      rate_limits: {
        Row: {
          bucket: string
          count: number
          user_id: string
          window_start: string
        }
        Insert: {
          bucket: string
          count?: number
          user_id: string
          window_start?: string
        }
        Update: {
          bucket?: string
          count?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      animal_breeds: {
        Row: {
          created_at: string
          id: string
          name: string
          species: Database["public"]["Enums"]["animal_species"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          species: Database["public"]["Enums"]["animal_species"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          species?: Database["public"]["Enums"]["animal_species"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      animal_lots: {
        Row: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id: string
          created_at: string
          entry_date: string
          entry_type: Database["public"]["Enums"]["animal_lot_entry_type"]
          entry_weight_kg: number
          farm_id: string | null
          gta: string | null
          health_status: Database["public"]["Enums"]["animal_health_status"]
          id: string
          initial_cost: number
          initial_quantity: number
          invoice_number: string | null
          name: string
          price_per_kg: number
          quantity: number
          sex: Database["public"]["Enums"]["animal_lot_sex"]
          species: Database["public"]["Enums"]["animal_species"]
          updated_at: string
          user_id: string
        }
        Insert: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id: string
          created_at?: string
          entry_date: string
          entry_type: Database["public"]["Enums"]["animal_lot_entry_type"]
          entry_weight_kg: number
          farm_id?: string | null
          gta?: string | null
          health_status?: Database["public"]["Enums"]["animal_health_status"]
          id?: string
          initial_quantity?: number
          invoice_number?: string | null
          name: string
          price_per_kg: number
          quantity: number
          sex: Database["public"]["Enums"]["animal_lot_sex"]
          species: Database["public"]["Enums"]["animal_species"]
          updated_at?: string
          user_id: string
        }
        Update: {
          age_range?: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id?: string
          created_at?: string
          entry_date?: string
          entry_type?: Database["public"]["Enums"]["animal_lot_entry_type"]
          entry_weight_kg?: number
          farm_id?: string | null
          gta?: string | null
          health_status?: Database["public"]["Enums"]["animal_health_status"]
          id?: string
          initial_quantity?: number
          invoice_number?: string | null
          name?: string
          price_per_kg?: number
          quantity?: number
          sex?: Database["public"]["Enums"]["animal_lot_sex"]
          species?: Database["public"]["Enums"]["animal_species"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "animal_lots_breed_id_fkey"
            columns: ["breed_id"]
            isOneToOne: false
            referencedRelation: "animal_breeds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animal_lots_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      animals: {
        Row: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id: string | null
          created_at: string
          dia: string | null
          entry_date: string
          entry_type: Database["public"]["Enums"]["animal_lot_entry_type"]
          farm_id: string | null
          gta: string | null
          health_status: Database["public"]["Enums"]["animal_health_status"]
          id: string
          initial_cost: number
          invoice_number: string | null
          is_active: boolean
          lot_id: string | null
          exit_date: string | null
          exit_reason: string | null
          exit_type: Database["public"]["Enums"]["animal_loss_type"] | null
          price_per_kg: number
          species: Database["public"]["Enums"]["animal_species"]
          tag: string
          updated_at: string
          user_id: string
          weight_kg: number
        }
        Insert: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id?: string | null
          created_at?: string
          dia?: string | null
          entry_date: string
          entry_type: Database["public"]["Enums"]["animal_lot_entry_type"]
          farm_id?: string | null
          gta?: string | null
          health_status?: Database["public"]["Enums"]["animal_health_status"]
          id?: string
          invoice_number?: string | null
          is_active?: boolean
          lot_id?: string | null
          exit_date?: string | null
          exit_reason?: string | null
          exit_type?: Database["public"]["Enums"]["animal_loss_type"] | null
          price_per_kg: number
          species: Database["public"]["Enums"]["animal_species"]
          tag: string
          updated_at?: string
          user_id: string
          weight_kg: number
        }
        Update: {
          age_range?: Database["public"]["Enums"]["animal_lot_age_range"]
          breed_id?: string | null
          created_at?: string
          dia?: string | null
          entry_date?: string
          entry_type?: Database["public"]["Enums"]["animal_lot_entry_type"]
          farm_id?: string | null
          gta?: string | null
          health_status?: Database["public"]["Enums"]["animal_health_status"]
          id?: string
          invoice_number?: string | null
          is_active?: boolean
          lot_id?: string | null
          exit_date?: string | null
          exit_reason?: string | null
          exit_type?: Database["public"]["Enums"]["animal_loss_type"] | null
          price_per_kg?: number
          species?: Database["public"]["Enums"]["animal_species"]
          tag?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "animals_breed_id_fkey"
            columns: ["breed_id"]
            isOneToOne: false
            referencedRelation: "animal_breeds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animals_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animals_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "animal_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      animal_losses: {
        Row: {
          animal_id: string | null
          created_at: string
          dia: string | null
          id: string
          loss_type: Database["public"]["Enums"]["animal_loss_type"]
          lot_id: string | null
          occurred_on: string
          reason: string
          tag: string
          user_id: string
        }
        Insert: {
          animal_id?: string | null
          created_at?: string
          dia?: string | null
          id?: string
          loss_type: Database["public"]["Enums"]["animal_loss_type"]
          lot_id?: string | null
          occurred_on: string
          reason: string
          tag: string
          user_id: string
        }
        Update: {
          animal_id?: string | null
          created_at?: string
          dia?: string | null
          id?: string
          loss_type?: Database["public"]["Enums"]["animal_loss_type"]
          lot_id?: string | null
          occurred_on?: string
          reason?: string
          tag?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "animal_losses_animal_id_fkey"
            columns: ["animal_id"]
            isOneToOne: false
            referencedRelation: "animals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animal_losses_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "animal_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      animal_lot_losses: {
        Row: {
          created_at: string
          id: string
          loss_type: Database["public"]["Enums"]["animal_loss_type"]
          lot_id: string
          occurred_on: string
          quantity: number
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          loss_type: Database["public"]["Enums"]["animal_loss_type"]
          lot_id: string
          occurred_on: string
          quantity: number
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          loss_type?: Database["public"]["Enums"]["animal_loss_type"]
          lot_id?: string
          occurred_on?: string
          quantity?: number
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "animal_lot_losses_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "animal_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_allocations: {
        Row: {
          allocated_amount: number
          basis_value: number
          created_at: string
          expense_id: string
          id: string
          lot_id: string
          user_id: string
        }
        Insert: {
          allocated_amount: number
          basis_value: number
          created_at?: string
          expense_id: string
          id?: string
          lot_id: string
          user_id: string
        }
        Update: {
          allocated_amount?: number
          basis_value?: number
          created_at?: string
          expense_id?: string
          id?: string
          lot_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_allocations_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_allocations_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "animal_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          allocation_method: Database["public"]["Enums"]["expense_allocation_method"]
          amount: number
          created_at: string
          description: string
          expense_date: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          allocation_method: Database["public"]["Enums"]["expense_allocation_method"]
          amount: number
          created_at?: string
          description: string
          expense_date: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allocation_method?: Database["public"]["Enums"]["expense_allocation_method"]
          amount?: number
          created_at?: string
          description?: string
          expense_date?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lot_sales: {
        Row: {
          average_live_weight_kg: number | null
          average_weight_kg: number
          buyer_name: string
          created_at: string
          disclassification_discount: number
          id: string
          lot_id: string
          price_per_arroba: number
          quantity_sold: number
          sale_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          average_live_weight_kg?: number | null
          average_weight_kg: number
          buyer_name: string
          created_at?: string
          disclassification_discount?: number
          id?: string
          lot_id: string
          price_per_arroba: number
          quantity_sold: number
          sale_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          average_live_weight_kg?: number | null
          average_weight_kg?: number
          buyer_name?: string
          created_at?: string
          disclassification_discount?: number
          id?: string
          lot_id?: string
          price_per_arroba?: number
          quantity_sold?: number
          sale_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lot_sales_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "animal_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_price_references: {
        Row: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          average_weight_kg: number
          created_at: string
          id: string
          price_per_arroba: number
          sale_month: string
          sex: Database["public"]["Enums"]["animal_lot_sex"]
          species: Database["public"]["Enums"]["animal_species"]
        }
        Insert: {
          age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          average_weight_kg: number
          created_at?: string
          id?: string
          price_per_arroba: number
          sale_month: string
          sex: Database["public"]["Enums"]["animal_lot_sex"]
          species: Database["public"]["Enums"]["animal_species"]
        }
        Update: {
          age_range?: Database["public"]["Enums"]["animal_lot_age_range"]
          average_weight_kg?: number
          created_at?: string
          id?: string
          price_per_arroba?: number
          sale_month?: string
          sex?: Database["public"]["Enums"]["animal_lot_sex"]
          species?: Database["public"]["Enums"]["animal_species"]
        }
        Relationships: []
      }
      user_onboarding: {
        Row: {
          completed_at: string | null
          completed_reason: string | null
          created_at: string
          first_seen_at: string
          skipped_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          completed_reason?: string | null
          created_at?: string
          first_seen_at?: string
          skipped_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completed_reason?: string | null
          created_at?: string
          first_seen_at?: string
          skipped_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      farms: {
        Row: {
          area_hectares: number
          created_at: string
          culture_type: Database["public"]["Enums"]["farm_culture_type"]
          id: string
          location: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          area_hectares: number
          created_at?: string
          culture_type: Database["public"]["Enums"]["farm_culture_type"]
          id?: string
          location: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area_hectares?: number
          created_at?: string
          culture_type?: Database["public"]["Enums"]["farm_culture_type"]
          id?: string
          location?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      farm_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          expires_at: string
          farm_id: string
          id: string
          invited_by: string
          invited_by_email: string | null
          invited_by_name: string | null
          invited_email: string
          owner_user_id: string
          read_permissions: string[]
          revoked_at: string | null
          status: string
          token_hash: string
          updated_at: string
          write_permissions: string[]
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          farm_id: string
          id?: string
          invited_by: string
          invited_by_email?: string | null
          invited_by_name?: string | null
          invited_email: string
          owner_user_id: string
          read_permissions: string[]
          revoked_at?: string | null
          status?: string
          token_hash: string
          updated_at?: string
          write_permissions?: string[]
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          farm_id?: string
          id?: string
          invited_by?: string
          invited_by_email?: string | null
          invited_by_name?: string | null
          invited_email?: string
          owner_user_id?: string
          read_permissions?: string[]
          revoked_at?: string | null
          status?: string
          token_hash?: string
          updated_at?: string
          write_permissions?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "farm_invitations_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      farm_members: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          farm_id: string
          id: string
          owner_user_id: string
          read_permissions: string[]
          role: string
          updated_at: string
          user_id: string
          write_permissions: string[]
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          farm_id: string
          id?: string
          owner_user_id: string
          read_permissions?: string[]
          role?: string
          updated_at?: string
          user_id: string
          write_permissions?: string[]
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          farm_id?: string
          id?: string
          owner_user_id?: string
          read_permissions?: string[]
          role?: string
          updated_at?: string
          user_id?: string
          write_permissions?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "farm_members_farm_id_fkey"
            columns: ["farm_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json | null
          farm_id: string | null
          id: string
          resource_id: string | null
          resource_name: string | null
          resource_type: string
          user_id: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          farm_id?: string | null
          id?: string
          resource_id?: string | null
          resource_name?: string | null
          resource_type: string
          user_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          farm_id?: string | null
          id?: string
          resource_id?: string | null
          resource_name?: string | null
          resource_type?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      accept_farm_invitation: {
        Args: {
          p_token_hash: string
        }
        Returns: Json
      }
      get_farm_invitation_preview: {
        Args: {
          p_token_hash: string
        }
        Returns: Json
      }
      clear_user_data: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      consume_rate_limit: {
        Args: {
          p_bucket: string
          p_max_requests: number
          p_window_seconds: number
        }
        Returns: Json
      }
      create_animal_lot_with_animals: {
        Args: {
          p_age_range: Database["public"]["Enums"]["animal_lot_age_range"]
          p_breed_id: string
          p_entry_date: string
          p_entry_type: Database["public"]["Enums"]["animal_lot_entry_type"]
          p_entry_weight_kg: number
          p_farm_id: string | null
          p_gta: string | null
          p_health_status: Database["public"]["Enums"]["animal_health_status"]
          p_invoice_number: string | null
          p_name: string
          p_price_per_kg: number
          p_quantity: number
          p_sex: Database["public"]["Enums"]["animal_lot_sex"]
          p_species: Database["public"]["Enums"]["animal_species"]
        }
        Returns: Json
      }
      create_expense_with_allocations: {
        Args: {
          p_allocation_method: Database["public"]["Enums"]["expense_allocation_method"]
          p_amount: number
          p_description: string
          p_expense_date: string
          p_lot_ids: string[]
        }
        Returns: Json
      }
      delete_animal_loss: {
        Args: {
          p_loss_id: string
        }
        Returns: Json
      }
      delete_animal_lot_loss: {
        Args: {
          p_loss_id: string
        }
        Returns: Json
      }
      record_lot_sale: {
        Args: {
          p_average_weight_kg: number
          p_buyer_name: string
          p_disclassification_discount: number
          p_lot_id: string
          p_price_per_arroba: number
          p_quantity_sold: number
          p_sale_date: string
        }
        Returns: Json
      }
      record_animal_loss: {
        Args: {
          p_animal_id: string
          p_loss_type: Database["public"]["Enums"]["animal_loss_type"]
          p_occurred_on: string
          p_reason: string
        }
        Returns: Json
      }
      record_animal_lot_loss: {
        Args: {
          p_loss_type: Database["public"]["Enums"]["animal_loss_type"]
          p_lot_id: string
          p_occurred_on: string
          p_quantity: number
          p_reason: string
        }
        Returns: Json
      }
      update_animal_loss: {
        Args: {
          p_loss_id: string
          p_loss_type: Database["public"]["Enums"]["animal_loss_type"]
          p_occurred_on: string
          p_reason: string
        }
        Returns: Json
      }
      update_animal_lot_loss: {
        Args: {
          p_loss_id: string
          p_loss_type: Database["public"]["Enums"]["animal_loss_type"]
          p_occurred_on: string
          p_quantity: number
          p_reason: string
        }
        Returns: Json
      }
      undo_lot_sale: {
        Args: {
          p_sale_id: string
        }
        Returns: Json
      }
      create_sale_price_reference: {
        Args: {
          p_sale_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      animal_loss_type: "perda" | "morte"
      animal_health_status:
        | "saudavel"
        | "observacao"
        | "tratamento"
        | "quarentena"
      animal_lot_age_range: "0_4" | "5_12" | "13_24" | "25_36" | "36_plus"
      animal_lot_entry_type: "compra" | "nascimento"
      animal_lot_sex: "macho" | "femea" | "misto"
      animal_species:
        | "bovino"
        | "suino"
        | "ovino"
        | "caprino"
        | "equino"
        | "aves"
        | "outro"
      farm_culture_type:
        | "soja"
        | "milho"
        | "cafe"
        | "cana"
        | "algodao"
        | "pastagem"
        | "recria_engorda"
        | "misto"
        | "outro"
      expense_allocation_method: "cabecas" | "peso"
    }
    CompositeTypes: Record<string, never>
  }
}

export type Farm = Database["public"]["Tables"]["farms"]["Row"]
export type FarmInsert = Database["public"]["Tables"]["farms"]["Insert"]
export type FarmUpdate = Database["public"]["Tables"]["farms"]["Update"]
export type FarmInvitation =
  Database["public"]["Tables"]["farm_invitations"]["Row"]
export type FarmInvitationInsert =
  Database["public"]["Tables"]["farm_invitations"]["Insert"]
export type FarmInvitationUpdate =
  Database["public"]["Tables"]["farm_invitations"]["Update"]
export type FarmMember = Database["public"]["Tables"]["farm_members"]["Row"]
export type FarmMemberInsert =
  Database["public"]["Tables"]["farm_members"]["Insert"]
export type FarmMemberUpdate =
  Database["public"]["Tables"]["farm_members"]["Update"]
export type AnimalBreed = Database["public"]["Tables"]["animal_breeds"]["Row"]
export type AnimalBreedInsert =
  Database["public"]["Tables"]["animal_breeds"]["Insert"]
export type AnimalBreedUpdate =
  Database["public"]["Tables"]["animal_breeds"]["Update"]
export type Animal = Database["public"]["Tables"]["animals"]["Row"]
export type AnimalInsert = Database["public"]["Tables"]["animals"]["Insert"]
export type AnimalUpdate = Database["public"]["Tables"]["animals"]["Update"]
export type AnimalLoss = Database["public"]["Tables"]["animal_losses"]["Row"]
export type AnimalLossInsert =
  Database["public"]["Tables"]["animal_losses"]["Insert"]
export type AnimalLot = Database["public"]["Tables"]["animal_lots"]["Row"]
export type AnimalLotInsert =
  Database["public"]["Tables"]["animal_lots"]["Insert"]
export type AnimalLotUpdate =
  Database["public"]["Tables"]["animal_lots"]["Update"]
export type AnimalLotLoss =
  Database["public"]["Tables"]["animal_lot_losses"]["Row"]
export type AnimalLotLossInsert =
  Database["public"]["Tables"]["animal_lot_losses"]["Insert"]
export type Expense = Database["public"]["Tables"]["expenses"]["Row"]
export type ExpenseInsert = Database["public"]["Tables"]["expenses"]["Insert"]
export type ExpenseUpdate = Database["public"]["Tables"]["expenses"]["Update"]
export type ExpenseAllocation =
  Database["public"]["Tables"]["expense_allocations"]["Row"]
export type ExpenseAllocationInsert =
  Database["public"]["Tables"]["expense_allocations"]["Insert"]
export type LotSale = Database["public"]["Tables"]["lot_sales"]["Row"]
export type LotSaleInsert = Database["public"]["Tables"]["lot_sales"]["Insert"]
export type LotSaleUpdate = Database["public"]["Tables"]["lot_sales"]["Update"]
export type SalePriceReference =
  Database["public"]["Tables"]["sale_price_references"]["Row"]
export type SalePriceReferenceInsert =
  Database["public"]["Tables"]["sale_price_references"]["Insert"]
export type UserOnboarding =
  Database["public"]["Tables"]["user_onboarding"]["Row"]
export type UserOnboardingInsert =
  Database["public"]["Tables"]["user_onboarding"]["Insert"]
export type CultureType = Database["public"]["Enums"]["farm_culture_type"]
export type AnimalSpecies = Database["public"]["Enums"]["animal_species"]
export type AnimalHealthStatus =
  Database["public"]["Enums"]["animal_health_status"]
export type AnimalLossType = Database["public"]["Enums"]["animal_loss_type"]
export type AnimalLotEntryType =
  Database["public"]["Enums"]["animal_lot_entry_type"]
export type AnimalLotSex = Database["public"]["Enums"]["animal_lot_sex"]
export type AnimalLotAgeRange =
  Database["public"]["Enums"]["animal_lot_age_range"]
export type ExpenseAllocationMethod =
  Database["public"]["Enums"]["expense_allocation_method"]
export type ActivityLog = Database["public"]["Tables"]["activity_logs"]["Row"]
