
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "artists": {
                  Row: {
                    "event": string | null,"genre": string,"id": string,"image_url": string | null,"name": string,"playlist_url": string | null,"spotify_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "event"?: string | null,"genre": string,"id"?: string,"image_url"?: string | null,"name": string,"playlist_url"?: string | null,"spotify_id"?: string | null
                  }
                  Update: {
                    "event"?: string | null,"genre"?: string,"id"?: string,"image_url"?: string | null,"name"?: string,"playlist_url"?: string | null,"spotify_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"crew_leaves": {
                  Row: {
                    "crew_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "crew_id": string,"user_id": string
                  }
                  Update: {
                    "crew_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "crew_leaves_crew_id_fkey"
      columns: ["crew_id"]
isOneToOne: false
      referencedRelation: "crews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crew_leaves_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"crew_members": {
                  Row: {
                    "crew_id": string,"is_seed": boolean,"joined_at": string,"set_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "crew_id": string,"is_seed"?: boolean,"joined_at"?: string,"set_id": string,"user_id": string
                  }
                  Update: {
                    "crew_id"?: string,"is_seed"?: boolean,"joined_at"?: string,"set_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "crew_members_crew_id_fkey"
      columns: ["crew_id"]
isOneToOne: false
      referencedRelation: "crews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crew_members_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crew_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"crew_votes": {
                  Row: {
                    "again": boolean,"crew_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "again": boolean,"crew_id": string,"user_id": string
                  }
                  Update: {
                    "again"?: boolean,"crew_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "crew_votes_crew_id_fkey"
      columns: ["crew_id"]
isOneToOne: false
      referencedRelation: "crews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crew_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"crews": {
                  Row: {
                    "created_at": string,"id": string,"is_seed": boolean,"meet_point_id": string,"meet_time": string,"permanent": boolean,"set_id": string,"size_limit": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_seed"?: boolean,"meet_point_id": string,"meet_time": string,"permanent"?: boolean,"set_id": string,"size_limit"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_seed"?: boolean,"meet_point_id"?: string,"meet_time"?: string,"permanent"?: boolean,"set_id"?: string,"size_limit"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "crews_meet_point_id_fkey"
      columns: ["meet_point_id"]
isOneToOne: false
      referencedRelation: "meet_points"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "crews_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "sets"
      referencedColumns: ["id"]
    }
                  ]
                },"event_tickets": {
                  Row: {
                    "event": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event": string,"user_id": string
                  }
                  Update: {
                    "event"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_tickets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"festivals": {
                  Row: {
                    "brand": string,"end_date": string,"id": string,"name": string,"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string,"end_date": string,"id"?: string,"name": string,"start_date": string
                  }
                  Update: {
                    "brand"?: string,"end_date"?: string,"id"?: string,"name"?: string,"start_date"?: string
                  }
                  Relationships: [
                    
                  ]
                },"meet_points": {
                  Row: {
                    "festival_id": string,"id": string,"label": string,"stage": string
                  }
                  ComputedFields: never
                  Insert: {
                    "festival_id": string,"id"?: string,"label": string,"stage": string
                  }
                  Update: {
                    "festival_id"?: string,"id"?: string,"label"?: string,"stage"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meet_points_festival_id_fkey"
      columns: ["festival_id"]
isOneToOne: false
      referencedRelation: "festivals"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"crew_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"crew_id": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"crew_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_crew_id_fkey"
      columns: ["crew_id"]
isOneToOne: false
      referencedRelation: "crews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"crew_id": string,"id": string,"message_id": string | null,"reason": string,"reporter_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"crew_id": string,"id"?: string,"message_id"?: string | null,"reason": string,"reporter_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"crew_id"?: string,"id"?: string,"message_id"?: string | null,"reason"?: string,"reporter_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_crew_id_fkey"
      columns: ["crew_id"]
isOneToOne: false
      referencedRelation: "crews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"set_attendance": {
                  Row: {
                    "created_at": string,"set_id": string,"simulated": boolean,"user_id": string,"women_only": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"set_id": string,"simulated"?: boolean,"user_id": string,"women_only"?: boolean | null
                  }
                  Update: {
                    "created_at"?: string,"set_id"?: string,"simulated"?: boolean,"user_id"?: string,"women_only"?: boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "set_attendance_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "set_attendance_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"sets": {
                  Row: {
                    "artist_id": string,"day": string,"end_time": string,"event": string | null,"festival_id": string,"id": string,"stage": string,"start_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "artist_id": string,"day": string,"end_time": string,"event"?: string | null,"festival_id": string,"id"?: string,"stage": string,"start_time": string
                  }
                  Update: {
                    "artist_id"?: string,"day"?: string,"end_time"?: string,"event"?: string | null,"festival_id"?: string,"id"?: string,"stage"?: string,"start_time"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sets_artist_id_fkey"
      columns: ["artist_id"]
isOneToOne: false
      referencedRelation: "artists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sets_festival_id_fkey"
      columns: ["festival_id"]
isOneToOne: false
      referencedRelation: "festivals"
      referencedColumns: ["id"]
    }
                  ]
                },"tickets": {
                  Row: {
                    "birth_date": string,"code": string,"festival_id": string,"holder_name": string,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"code": string,"festival_id": string,"holder_name": string,"used_by"?: string | null
                  }
                  Update: {
                    "birth_date"?: string,"code"?: string,"festival_id"?: string,"holder_name"?: string,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tickets_festival_id_fkey"
      columns: ["festival_id"]
isOneToOne: false
      referencedRelation: "festivals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_used_by_fkey"
      columns: ["used_by"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"user_artists": {
                  Row: {
                    "artist_id": string,"source": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "artist_id": string,"source"?: string,"user_id": string
                  }
                  Update: {
                    "artist_id"?: string,"source"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_artists_artist_id_fkey"
      columns: ["artist_id"]
isOneToOne: false
      referencedRelation: "artists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_artists_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"user_spotify_artists": {
                  Row: {
                    "genre": string | null,"name": string,"spotify_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "genre"?: string | null,"name": string,"spotify_id": string,"user_id": string
                  }
                  Update: {
                    "genre"?: string | null,"name"?: string,"spotify_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_spotify_artists_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "agreed_conduct": boolean,"birth_date": string,"created_at": string,"email": string | null,"fan_level": number | null,"first_name": string,"gender": string | null,"id": string,"is_seed": boolean,"party_style": string | null,"verified": boolean,"women_only": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_conduct"?: boolean,"birth_date": string,"created_at"?: string,"email"?: string | null,"fan_level"?: number | null,"first_name": string,"gender"?: string | null,"id": string,"is_seed"?: boolean,"party_style"?: string | null,"verified"?: boolean,"women_only"?: boolean
                  }
                  Update: {
                    "agreed_conduct"?: boolean,"birth_date"?: string,"created_at"?: string,"email"?: string | null,"fan_level"?: number | null,"first_name"?: string,"gender"?: string | null,"id"?: string,"is_seed"?: boolean,"party_style"?: string | null,"verified"?: boolean,"women_only"?: boolean
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "fan_ratings":
{ Args: Record<PropertyKey, never>; Returns: {
              "blocked": boolean,"no": number,"rating": number,"reports": number,"user_id": string,"yes": number
            }[]
                           },
"i_am_blocked":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_crew_member":
{ Args: { "c": string }; Returns: boolean
                           },
"reset_demo":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
