export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      circles: {
        Row: {
          id: string
          name: string
          invite_code: string
          created_by: string
          created_at: string
          updated_at: string
          max_members: number
          is_active: boolean
        }
        Insert: {
          id?: string
          name: string
          invite_code: string
          created_by: string
          created_at?: string
          updated_at?: string
          max_members?: number
          is_active?: boolean
        }
        Update: {
          id?: string
          name?: string
          invite_code?: string
          created_by?: string
          created_at?: string
          updated_at?: string
          max_members?: number
          is_active?: boolean
        }
      }
      users: {
        Row: {
          id: string
          email: string
          display_name: string
          avatar_url: string | null
          role: 'patient' | 'caregiver'
          circle_id: string | null
          joined_at: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          display_name: string
          avatar_url?: string | null
          role: 'patient' | 'caregiver'
          circle_id?: string | null
          joined_at?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          display_name?: string
          avatar_url?: string | null
          role?: 'patient' | 'caregiver'
          circle_id?: string | null
          joined_at?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          circle_id: string
          created_by: string
          title: string
          description: string
          task_date: string
          start_time: string
          end_time: string
          frequency: 'daily' | 'weekly' | 'monthly' | 'once'
          location: string
          category: 'meal' | 'delivery' | 'laundry' | 'ride' | 'visit' | 'meds' | 'other'
          max_slots: number
          claimed_slots: number
          status: 'active' | 'completed' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          circle_id: string
          created_by: string
          title: string
          description: string
          task_date: string
          start_time: string
          end_time: string
          frequency?: 'daily' | 'weekly' | 'monthly' | 'once'
          location: string
          category?: 'meal' | 'delivery' | 'laundry' | 'ride' | 'visit' | 'meds' | 'other'
          max_slots?: number
          claimed_slots?: number
          status?: 'active' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          circle_id?: string
          created_by?: string
          title?: string
          description?: string
          task_date?: string
          start_time?: string
          end_time?: string
          frequency?: 'daily' | 'weekly' | 'monthly' | 'once'
          location?: string
          category?: 'meal' | 'delivery' | 'laundry' | 'ride' | 'visit' | 'meds' | 'other'
          max_slots?: number
          claimed_slots?: number
          status?: 'active' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      task_claims: {
        Row: {
          id: string
          task_id: string
          claimed_by: string
          claimed_at: string
          status: 'claimed' | 'completed' | 'cancelled'
          notes: string | null
        }
        Insert: {
          id?: string
          task_id: string
          claimed_by: string
          claimed_at?: string
          status?: 'claimed' | 'completed' | 'cancelled'
          notes?: string | null
        }
        Update: {
          id?: string
          task_id?: string
          claimed_by?: string
          claimed_at?: string
          status?: 'claimed' | 'completed' | 'cancelled'
          notes?: string | null
        }
      }
      chat_messages: {
        Row: {
          id: string
          circle_id: string
          sender_id: string
          message: string
          message_type: 'text' | 'update' | 'alert'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          circle_id: string
          sender_id: string
          message: string
          message_type?: 'text' | 'update' | 'alert'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          circle_id?: string
          sender_id?: string
          message?: string
          message_type?: 'text' | 'update' | 'alert'
          created_at?: string
          updated_at?: string
        }
      }
      patient_updates: {
        Row: {
          id: string
          circle_id: string
          patient_id: string
          update_type: 'mood' | 'chemo' | 'general'
          mood_status: 'great' | 'good' | 'okay' | 'tough' | 'bad'
          message: string
          is_alert: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          circle_id: string
          patient_id: string
          update_type: 'mood' | 'chemo' | 'general'
          mood_status: 'great' | 'good' | 'okay' | 'tough' | 'bad'
          message: string
          is_alert?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          circle_id?: string
          patient_id?: string
          update_type?: 'mood' | 'chemo' | 'general'
          mood_status?: 'great' | 'good' | 'okay' | 'tough' | 'bad'
          message?: string
          is_alert?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      chemo_treatments: {
        Row: {
          id: string
          circle_id: string
          patient_id: string
          start_date: string
          cycle_length_days: number
          total_cycles: number
          current_cycle: number
          treatment_dates: Json
          status: 'active' | 'completed' | 'paused'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          circle_id: string
          patient_id: string
          start_date: string
          cycle_length_days?: number
          total_cycles: number
          current_cycle?: number
          treatment_dates: Json
          status?: 'active' | 'completed' | 'paused'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          circle_id?: string
          patient_id?: string
          start_date?: string
          cycle_length_days?: number
          total_cycles?: number
          current_cycle?: number
          treatment_dates?: Json
          status?: 'active' | 'completed' | 'paused'
          created_at?: string
          updated_at?: string
        }
      }
      gifts: {
        Row: {
          id: string
          circle_id: string
          sender_id: string
          amount: number
          message: string | null
          zelle_qr_code: string | null
          zelle_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          circle_id: string
          sender_id: string
          amount: number
          message?: string | null
          zelle_qr_code?: string | null
          zelle_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          circle_id?: string
          sender_id?: string
          amount?: number
          message?: string | null
          zelle_qr_code?: string | null
          zelle_id?: string | null
          created_at?: string
        }
      }
      email_notifications: {
        Row: {
          id: string
          user_id: string
          notification_type: 'bad_day_alert' | 'task_claim' | 'slot_reopening' | 'gift_received'
          subject: string
          content: string
          sent_at: string | null
          status: 'pending' | 'sent' | 'failed'
        }
        Insert: {
          id?: string
          user_id: string
          notification_type: 'bad_day_alert' | 'task_claim' | 'slot_reopening' | 'gift_received'
          subject: string
          content: string
          sent_at?: string | null
          status?: 'pending' | 'sent' | 'failed'
        }
        Update: {
          id?: string
          user_id?: string
          notification_type?: 'bad_day_alert' | 'task_claim' | 'slot_reopening' | 'gift_received'
          subject?: string
          content?: string
          sent_at?: string | null
          status?: 'pending' | 'sent' | 'failed'
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
