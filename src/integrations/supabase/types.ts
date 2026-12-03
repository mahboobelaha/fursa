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
      checkpoint_responses: {
        Row: {
          correct: boolean
          created_at: string
          id: string
          score: number
          selected_dimensions: string[]
          selected_preference: string
          session_id: string
          submitted_at: string
          task_id: string
          updated_at: string
          worker_id: string
          written_reason: string
        }
        ComputedFields: never
        Insert: {
          correct: boolean
          created_at?: string
          id?: string
          score: number
          selected_dimensions?: string[]
          selected_preference: string
          session_id: string
          submitted_at?: string
          task_id: string
          updated_at?: string
          worker_id: string
          written_reason?: string
        }
        Update: {
          correct?: boolean
          created_at?: string
          id?: string
          score?: number
          selected_dimensions?: string[]
          selected_preference?: string
          session_id?: string
          submitted_at?: string
          task_id?: string
          updated_at?: string
          worker_id?: string
          written_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkpoint_responses_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "checkpoint_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkpoint_responses_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "practice_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkpoint_responses_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      checkpoint_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          module_position: number
          passed: boolean | null
          score: number | null
          started_at: string
          status: string
          task_ids: string[]
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          module_position?: number
          passed?: boolean | null
          score?: number | null
          started_at?: string
          status?: string
          task_ids: string[]
          updated_at?: string
          worker_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          module_position?: number
          passed?: boolean | null
          score?: number | null
          started_at?: string
          status?: string
          task_ids?: string[]
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkpoint_sessions_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      demo_training_answers: {
        Row: {
          assessment_answers: number[]
          created_at: string
          practice_answer: number
          practice_feedback: string
          track_slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_answers: number[]
          created_at?: string
          practice_answer: number
          practice_feedback: string
          track_slug: string
          updated_at?: string
        }
        Update: {
          assessment_answers?: number[]
          created_at?: string
          practice_answer?: number
          practice_feedback?: string
          track_slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_training_answers_track_slug_fkey"
            columns: ["track_slug"]
            isOneToOne: true
            referencedRelation: "demo_training_tracks"
            referencedColumns: ["slug"]
          },
        ]
      }
      demo_training_tracks: {
        Row: {
          assessment: NonNullable<Json>
          created_at: string
          description: string
          duration: string
          lesson: string
          practice: NonNullable<Json>
          skills: string[]
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment: NonNullable<Json>
          created_at?: string
          description: string
          duration: string
          lesson: string
          practice: NonNullable<Json>
          skills: string[]
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          assessment?: NonNullable<Json>
          created_at?: string
          description?: string
          duration?: string
          lesson?: string
          practice?: NonNullable<Json>
          skills?: string[]
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      employer_organizations: {
        Row: {
          business_email: string
          contact_person: string
          country: string
          created_at: string
          description: string
          employer_id: string
          organization_name: string
          organization_type: string
          updated_at: string
          website: string
          work_types: string[]
        }
        ComputedFields: never
        Insert: {
          business_email?: string
          contact_person?: string
          country?: string
          created_at?: string
          description?: string
          employer_id: string
          organization_name?: string
          organization_type?: string
          updated_at?: string
          website?: string
          work_types?: string[]
        }
        Update: {
          business_email?: string
          contact_person?: string
          country?: string
          created_at?: string
          description?: string
          employer_id?: string
          organization_name?: string
          organization_type?: string
          updated_at?: string
          website?: string
          work_types?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "employer_organizations_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      employer_verifications: {
        Row: {
          created_at: string
          employer_id: string
          feedback: string
          reviewed_by: string | null
          submitted_at: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employer_id: string
          feedback?: string
          reviewed_by?: string | null
          submitted_at?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          employer_id?: string
          feedback?: string
          reviewed_by?: string | null
          submitted_at?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employer_verifications_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: true
            referencedRelation: "employer_organizations"
            referencedColumns: ["employer_id"]
          },
          {
            foreignKeyName: "employer_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          assignment_capacity: number
          created_at: string
          description: string
          employer_id: string | null
          estimated_time: string
          evaluation_criteria: string[]
          id: string
          is_demo: boolean
          payment_sats: number
          required_credential_slug: string | null
          required_language: string | null
          required_region: string | null
          required_skills: string[]
          requires_verification: boolean
          slug: string
          status: string
          submission_deadline: string | null
          task_count: number
          task_instructions: string
          title: string
          updated_at: string
          work_category: string
        }
        ComputedFields: never
        Insert: {
          assignment_capacity?: number
          created_at?: string
          description: string
          employer_id?: string | null
          estimated_time: string
          evaluation_criteria?: string[]
          id?: string
          is_demo?: boolean
          payment_sats: number
          required_credential_slug?: string | null
          required_language?: string | null
          required_region?: string | null
          required_skills?: string[]
          requires_verification?: boolean
          slug: string
          status?: string
          submission_deadline?: string | null
          task_count: number
          task_instructions?: string
          title: string
          updated_at?: string
          work_category?: string
        }
        Update: {
          assignment_capacity?: number
          created_at?: string
          description?: string
          employer_id?: string | null
          estimated_time?: string
          evaluation_criteria?: string[]
          id?: string
          is_demo?: boolean
          payment_sats?: number
          required_credential_slug?: string | null
          required_language?: string | null
          required_region?: string | null
          required_skills?: string[]
          requires_verification?: boolean
          slug?: string
          status?: string
          submission_deadline?: string | null
          task_count?: number
          task_instructions?: string
          title?: string
          updated_at?: string
          work_category?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_review_history: {
        Row: {
          actor_id: string | null
          created_at: string
          employer_id: string
          entry_type: string
          feedback: string
          id: string
          internal_note: string
          organization_snapshot: Json | null
          previous_status: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          employer_id: string
          entry_type: string
          feedback?: string
          id?: string
          internal_note?: string
          organization_snapshot?: Json | null
          previous_status?: string | null
          updated_at?: string
          verification_status: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          employer_id?: string
          entry_type?: string
          feedback?: string
          id?: string
          internal_note?: string
          organization_snapshot?: Json | null
          previous_status?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_review_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_review_history_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "employer_organizations"
            referencedColumns: ["employer_id"]
          },
        ]
      }
      practice_task_reference_answers: {
        Row: {
          acceptable_alternatives: string[]
          created_at: string
          expected_issues: string[]
          expected_preference: string
          expert_explanation: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acceptable_alternatives?: string[]
          created_at?: string
          expected_issues?: string[]
          expected_preference: string
          expert_explanation: string
          task_id: string
          updated_at?: string
        }
        Update: {
          acceptable_alternatives?: string[]
          created_at?: string
          expected_issues?: string[]
          expected_preference?: string
          expert_explanation?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_task_reference_answers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "practice_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_tasks: {
        Row: {
          active: boolean
          context_passage: string | null
          created_at: string
          difficulty: string
          id: string
          instructions: string
          mode: string
          module_position: number
          position: number
          response_a: string
          response_b: string
          review_status: string
          rubric_dimensions: string[]
          slug: string
          source_type: string
          task_type: string
          title: string
          updated_at: string
          user_prompt: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          context_passage?: string | null
          created_at?: string
          difficulty: string
          id?: string
          instructions?: string
          mode?: string
          module_position?: number
          position?: number
          response_a: string
          response_b: string
          review_status?: string
          rubric_dimensions?: string[]
          slug: string
          source_type?: string
          task_type: string
          title?: string
          updated_at?: string
          user_prompt: string
        }
        Update: {
          active?: boolean
          context_passage?: string | null
          created_at?: string
          difficulty?: string
          id?: string
          instructions?: string
          mode?: string
          module_position?: number
          position?: number
          response_a?: string
          response_b?: string
          review_status?: string
          rubric_dimensions?: string[]
          slug?: string
          source_type?: string
          task_type?: string
          title?: string
          updated_at?: string
          user_prompt?: string
        }
        Relationships: []
      }
      production_tasks: {
        Row: {
          active: boolean
          context_passage: string | null
          created_at: string
          difficulty: string
          id: string
          instructions: string
          opportunity_id: string
          position: number
          response_a: string
          response_b: string
          rubric_dimensions: string[]
          title: string
          updated_at: string
          user_prompt: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          context_passage?: string | null
          created_at?: string
          difficulty?: string
          id?: string
          instructions: string
          opportunity_id: string
          position: number
          response_a: string
          response_b: string
          rubric_dimensions?: string[]
          title: string
          updated_at?: string
          user_prompt: string
        }
        Update: {
          active?: boolean
          context_passage?: string | null
          created_at?: string
          difficulty?: string
          id?: string
          instructions?: string
          opportunity_id?: string
          position?: number
          response_a?: string
          response_b?: string
          rubric_dimensions?: string[]
          title?: string
          updated_at?: string
          user_prompt?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_tasks_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_assignments: {
        Row: {
          accepted_at: string
          agreed_payment_sats: number
          approved_at: string | null
          created_at: string
          employer_note: string | null
          id: string
          opportunity_id: string
          paid_at: string | null
          quality_rating: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          revision_feedback: string | null
          status: string
          submitted_at: string | null
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          agreed_payment_sats: number
          approved_at?: string | null
          created_at?: string
          employer_note?: string | null
          id?: string
          opportunity_id: string
          paid_at?: string | null
          quality_rating?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_feedback?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          worker_id: string
        }
        Update: {
          accepted_at?: string
          agreed_payment_sats?: number
          approved_at?: string | null
          created_at?: string
          employer_note?: string | null
          id?: string
          opportunity_id?: string
          paid_at?: string | null
          quality_rating?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_feedback?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_assignments_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      project_payments: {
        Row: {
          amount_sats: number
          approved_at: string | null
          assignment_id: string
          created_at: string
          external_payment_id: string | null
          id: string
          lightning_address: string | null
          paid_at: string | null
          payment_error: string | null
          payment_hash: string | null
          payment_provider: string | null
          payment_status: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          amount_sats: number
          approved_at?: string | null
          assignment_id: string
          created_at?: string
          external_payment_id?: string | null
          id?: string
          lightning_address?: string | null
          paid_at?: string | null
          payment_error?: string | null
          payment_hash?: string | null
          payment_provider?: string | null
          payment_status?: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          amount_sats?: number
          approved_at?: string | null
          assignment_id?: string
          created_at?: string
          external_payment_id?: string | null
          id?: string
          lightning_address?: string | null
          paid_at?: string | null
          payment_error?: string | null
          payment_hash?: string | null
          payment_provider?: string | null
          payment_status?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_payments_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: true
            referencedRelation: "project_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_payments_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      project_task_responses: {
        Row: {
          assignment_id: string
          created_at: string
          id: string
          selected_dimensions: string[]
          selected_preference: string
          submitted_at: string
          task_id: string
          updated_at: string
          worker_id: string
          written_reason: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          id?: string
          selected_dimensions?: string[]
          selected_preference: string
          submitted_at?: string
          task_id: string
          updated_at?: string
          worker_id: string
          written_reason: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          id?: string
          selected_dimensions?: string[]
          selected_preference?: string
          submitted_at?: string
          task_id?: string
          updated_at?: string
          worker_id?: string
          written_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_task_responses_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "project_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_task_responses_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "production_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_task_responses_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      training_lessons: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          module_id: string
          position: number
          slug: string
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          module_id: string
          position: number
          slug: string
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          module_id?: string
          position?: number
          slug?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "training_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      training_modules: {
        Row: {
          created_at: string
          description: string
          id: string
          is_available: boolean
          pathway_id: string
          position: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_available?: boolean
          pathway_id: string
          position: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_available?: boolean
          pathway_id?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_modules_pathway_id_fkey"
            columns: ["pathway_id"]
            isOneToOne: false
            referencedRelation: "training_pathways"
            referencedColumns: ["id"]
          },
        ]
      }
      training_pathways: {
        Row: {
          created_at: string
          credential_title: string
          description: string
          estimated_duration: string
          id: string
          prepares_for: string[]
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_title?: string
          description?: string
          estimated_duration?: string
          id?: string
          prepares_for?: string[]
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credential_title?: string
          description?: string
          estimated_duration?: string
          id?: string
          prepares_for?: string[]
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      training_practice_answers: {
        Row: {
          correct_feedback: string
          created_at: string
          expected_choice: string
          expected_reasons: string[]
          incorrect_feedback: string
          missed_issue: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_feedback: string
          created_at?: string
          expected_choice: string
          expected_reasons?: string[]
          incorrect_feedback: string
          missed_issue?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          correct_feedback?: string
          created_at?: string
          expected_choice?: string
          expected_reasons?: string[]
          incorrect_feedback?: string
          missed_issue?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_practice_answers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "training_practice_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      training_practice_tasks: {
        Row: {
          choice_options: NonNullable<Json>
          created_at: string
          id: string
          instructions: string
          lesson_id: string
          reason_options: NonNullable<Json>
          response_a: string
          response_b: string
          slug: string
          updated_at: string
          user_prompt: string
        }
        ComputedFields: never
        Insert: {
          choice_options?: NonNullable<Json>
          created_at?: string
          id?: string
          instructions?: string
          lesson_id: string
          reason_options?: NonNullable<Json>
          response_a: string
          response_b: string
          slug: string
          updated_at?: string
          user_prompt: string
        }
        Update: {
          choice_options?: NonNullable<Json>
          created_at?: string
          id?: string
          instructions?: string
          lesson_id?: string
          reason_options?: NonNullable<Json>
          response_a?: string
          response_b?: string
          slug?: string
          updated_at?: string
          user_prompt?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_practice_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "training_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      worker_credentials: {
        Row: {
          created_at: string
          credential_slug: string
          demonstrated_skills: string[]
          id: string
          is_demo: boolean
          issued_at: string
          score: number
          session_id: string | null
          title: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_slug: string
          demonstrated_skills?: string[]
          id?: string
          is_demo?: boolean
          issued_at?: string
          score: number
          session_id?: string | null
          title: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          created_at?: string
          credential_slug?: string
          demonstrated_skills?: string[]
          id?: string
          is_demo?: boolean
          issued_at?: string
          score?: number
          session_id?: string | null
          title?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_credentials_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "checkpoint_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_credentials_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_demo_attempts: {
        Row: {
          answers: number[]
          created_at: string
          id: string
          passed: boolean
          score: number
          track_slug: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          answers: number[]
          created_at?: string
          id?: string
          passed: boolean
          score: number
          track_slug: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          answers?: number[]
          created_at?: string
          id?: string
          passed?: boolean
          score?: number
          track_slug?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_demo_attempts_track_slug_fkey"
            columns: ["track_slug"]
            isOneToOne: false
            referencedRelation: "demo_training_tracks"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "worker_demo_attempts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_demo_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          practice_attempts: number
          practice_passed: boolean
          stage: number
          track_slug: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          practice_attempts?: number
          practice_passed?: boolean
          stage?: number
          track_slug: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          practice_attempts?: number
          practice_passed?: boolean
          stage?: number
          track_slug?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_demo_progress_track_slug_fkey"
            columns: ["track_slug"]
            isOneToOne: false
            referencedRelation: "demo_training_tracks"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "worker_demo_progress_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_lesson_progress: {
        Row: {
          completed_at: string
          created_at: string
          lesson_id: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          created_at?: string
          lesson_id: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          completed_at?: string
          created_at?: string
          lesson_id?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "training_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_lesson_progress_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_payout_settings: {
        Row: {
          created_at: string
          lightning_address: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lightning_address: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          created_at?: string
          lightning_address?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_payout_settings_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: true
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_practice_attempts: {
        Row: {
          attempt_number: number
          choice: string
          choice_correct: boolean
          created_at: string
          explanation: string
          id: string
          practice_task_id: string | null
          reasons: string[]
          score: number | null
          task_id: string | null
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_number?: number
          choice: string
          choice_correct: boolean
          created_at?: string
          explanation?: string
          id?: string
          practice_task_id?: string | null
          reasons?: string[]
          score?: number | null
          task_id?: string | null
          updated_at?: string
          worker_id: string
        }
        Update: {
          attempt_number?: number
          choice?: string
          choice_correct?: boolean
          created_at?: string
          explanation?: string
          id?: string
          practice_task_id?: string | null
          reasons?: string[]
          score?: number | null
          task_id?: string | null
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_practice_attempts_practice_task_id_fkey"
            columns: ["practice_task_id"]
            isOneToOne: false
            referencedRelation: "practice_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_practice_attempts_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "training_practice_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_practice_attempts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_profiles: {
        Row: {
          certifications: string | null
          city_region: string | null
          country: string
          created_at: string
          education_level: string
          experience_areas: string[]
          experience_description: string | null
          field_of_study: string
          first_name: string
          graduation_status: string
          has_computer: boolean
          has_internet: boolean
          has_smartphone: boolean
          last_name: string
          onboarding_completed: boolean
          other_languages: string[]
          preferred_language: string
          professional_display_name: string | null
          school: string | null
          skills: string[]
          timezone: string
          updated_at: string
          user_id: string
          weekly_hours: string
          work_interests: string[]
        }
        ComputedFields: never
        Insert: {
          certifications?: string | null
          city_region?: string | null
          country?: string
          created_at?: string
          education_level?: string
          experience_areas?: string[]
          experience_description?: string | null
          field_of_study?: string
          first_name?: string
          graduation_status?: string
          has_computer?: boolean
          has_internet?: boolean
          has_smartphone?: boolean
          last_name?: string
          onboarding_completed?: boolean
          other_languages?: string[]
          preferred_language?: string
          professional_display_name?: string | null
          school?: string | null
          skills?: string[]
          timezone?: string
          updated_at?: string
          user_id: string
          weekly_hours?: string
          work_interests?: string[]
        }
        Update: {
          certifications?: string | null
          city_region?: string | null
          country?: string
          created_at?: string
          education_level?: string
          experience_areas?: string[]
          experience_description?: string | null
          field_of_study?: string
          first_name?: string
          graduation_status?: string
          has_computer?: boolean
          has_internet?: boolean
          has_smartphone?: boolean
          last_name?: string
          onboarding_completed?: boolean
          other_languages?: string[]
          preferred_language?: string
          professional_display_name?: string | null
          school?: string | null
          skills?: string[]
          timezone?: string
          updated_at?: string
          user_id?: string
          weekly_hours?: string
          work_interests?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "worker_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      worker_verifications: {
        Row: {
          created_at: string
          internal_notes: string | null
          organization_name: string
          submitted_at: string | null
          updated_at: string
          verification_method: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          internal_notes?: string | null
          organization_name?: string
          submitted_at?: string | null
          updated_at?: string
          verification_method?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          worker_id: string
        }
        Update: {
          created_at?: string
          internal_notes?: string | null
          organization_name?: string
          submitted_at?: string | null
          updated_at?: string
          verification_method?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_verifications_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_verifications_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: true
            referencedRelation: "worker_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_project_assignment: {
        Args: { _opportunity: string; _worker: string }
        Returns: string
      }
      add_organization_review_note: {
        Args: { _admin: string; _employer: string; _note: string }
        Returns: undefined
      }
      admin_review_organization: {
        Args: {
          _admin: string
          _employer: string
          _expected_status: string
          _feedback: string
          _internal_note: string
          _status: string
        }
        Returns: undefined
      }
      begin_project_payment: {
        Args: { _assignment: string; _employer: string }
        Returns: {
          amount_sats: number
          lightning_address: string
          payment_id: string
        }[]
      }
      confirm_project_payment: {
        Args: {
          _error: string
          _payment: string
          _provider: string
          _receipt: string
          _succeeded: boolean
        }
        Returns: undefined
      }
      employer_worker_badge: {
        Args: { _worker_id: string }
        Returns: {
          display_name: string
          verified: boolean
          verified_by_organization: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_verification: {
        Args: Record<PropertyKey, never>
        Returns: {
          organization_name: string
          submitted_at: string
          verification_status: string
          verified_at: string
        }[]
      }
      publish_employer_project: {
        Args: { _employer: string; _id: string }
        Returns: undefined
      }
      review_employer_organization: {
        Args: {
          _admin: string
          _employer: string
          _feedback: string
          _status: string
        }
        Returns: undefined
      }
      review_project_assignment: {
        Args: {
          _decision: string
          _employer: string
          _id: string
          _note: string
          _rating: string
        }
        Returns: undefined
      }
      review_verification: {
        Args: { _note: string; _status: string; _worker_id: string }
        Returns: undefined
      }
      save_employer_organization: {
        Args: { _employer: string; _profile: Json }
        Returns: undefined
      }
      save_employer_project: {
        Args: { _employer: string; _id: string; _project: Json; _tasks: Json }
        Returns: string
      }
      submit_employer_verification: {
        Args: { _employer: string }
        Returns: undefined
      }
      submit_practice_attempt: {
        Args: {
          _choice: string
          _explanation: string
          _reasons: string[]
          _task_id: string
        }
        Returns: {
          choice_correct: boolean
          expected_choice: string
          expected_reasons: string[]
          feedback: string
          missed_issue: string
        }[]
      }
      submit_verification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "worker" | "employer" | "admin"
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
      app_role: ["worker", "employer", "admin"],
    },
  },
} as const
