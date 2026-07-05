// Tipos de la base de datos Supabase (escritos a mano para reflejar 0001_init.sql).
// Pueden regenerarse con: supabase gen types typescript --linked > types/db.ts

export type CustomerState = "ACTIVE" | "INACTIVE";
export type LoanStatus =
  | "ACTIVE"
  | "CLOSED"
  | "CANCELLED"
  | "DEFAULTED"
  | "REFINANCED";
export type InstallmentStatus = "PENDING" | "PAID" | "LATE";
export type InterestType = "SIMPLE" | "FRENCH";

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: number;
          first_name: string;
          last_name: string;
          document_number: string;
          email: string | null;
          phone: string | null;
          state: CustomerState;
          created_at: string;
        };
        Insert: {
          id?: never;
          first_name: string;
          last_name: string;
          document_number: string;
          email?: string | null;
          phone?: string | null;
          state?: CustomerState;
          created_at?: string;
        };
        Update: {
          first_name?: string;
          last_name?: string;
          document_number?: string;
          email?: string | null;
          phone?: string | null;
          state?: CustomerState;
        };
        Relationships: [];
      };
      loans: {
        Row: {
          id: number;
          customer_id: number;
          principal: number;
          monthly_interest_rate: number;
          term_months: number;
          interest_type: InterestType;
          is_short_term: boolean;
          status: LoanStatus;
          disbursement_date: string;
          short_term_end_date: string | null;
          send_notification: string;
          created_at: string;
        };
        Insert: {
          id?: never;
          customer_id: number;
          principal: number;
          monthly_interest_rate: number;
          term_months: number;
          interest_type: InterestType;
          is_short_term?: boolean;
          status?: LoanStatus;
          disbursement_date: string;
          short_term_end_date?: string | null;
          send_notification?: string;
          created_at?: string;
        };
        Update: {
          status?: LoanStatus;
          send_notification?: string;
        };
        Relationships: [
          {
            foreignKeyName: "loans_customer_id_fkey";
            columns: ["customer_id"];
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
      installments: {
        Row: {
          id: number;
          loan_id: number;
          number: number;
          due_date: string;
          amount: number;
          interest: number;
          principal_part: number;
          remaining_balance: number;
          status: InstallmentStatus;
        };
        Insert: {
          id?: never;
          loan_id: number;
          number: number;
          due_date: string;
          amount: number;
          interest: number;
          principal_part: number;
          remaining_balance: number;
          status?: InstallmentStatus;
        };
        Update: {
          status?: InstallmentStatus;
        };
        Relationships: [
          {
            foreignKeyName: "installments_loan_id_fkey";
            columns: ["loan_id"];
            referencedRelation: "loans";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          id: number;
          installment_id: number;
          payment_date: string;
          amount: number;
          reference_number: string | null;
          payment_method: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          installment_id: number;
          payment_date: string;
          amount: number;
          reference_number?: string | null;
          payment_method: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "payments_installment_id_fkey";
            columns: ["installment_id"];
            referencedRelation: "installments";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      customer_state: CustomerState;
      loan_status: LoanStatus;
      installment_status: InstallmentStatus;
      interest_type: InterestType;
    };
    CompositeTypes: Record<never, never>;
  };
}

// Atajos de fila usados en la app
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type Loan = Database["public"]["Tables"]["loans"]["Row"];
export type Installment = Database["public"]["Tables"]["installments"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];

export type LoanWithCustomer = Loan & { customer: Customer | null };
