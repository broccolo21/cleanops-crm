export type Role = "admin" | "employee" | "client";

export interface User {
  id: string;
  keycloak_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
}

export interface Client {
  id: string;
  user_id: string | null;
  company_name: string;
  vat_number: string | null;
  address: string;
  city: string;
  postal_code: string;
  phone: string | null;
  email: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientCreate {
  company_name: string;
  vat_number?: string;
  address: string;
  city: string;
  postal_code: string;
  phone?: string;
  email: string;
  notes?: string;
  user_id?: string;
}

export interface Site {
  id: string;
  client_id: string;
  name: string;
  address: string;
  city: string;
  postal_code: string;
  contact_name: string | null;
  contact_phone: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteCreate {
  name: string;
  address: string;
  city: string;
  postal_code: string;
  contact_name?: string;
  contact_phone?: string;
  notes?: string;
}

export interface Employee {
  id: string;
  user_id: string;
  employee_code: string;
  phone: string | null;
  hire_date: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user?: User;
}

export interface EmployeeCreate {
  user_id: string;
  employee_code: string;
  phone?: string;
  hire_date?: string;
  notes?: string;
}

export interface Job {
  id: string;
  client_id: string;
  site_id: string;
  title: string;
  description: string | null;
  recurrence: string;
  day_of_week: number | null;
  preferred_time: string | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  client?: Client;
  site?: Site;
}

export interface JobCreate {
  client_id: string;
  site_id: string;
  title: string;
  description?: string;
  recurrence: string;
  day_of_week?: number;
  preferred_time?: string;
  start_date: string;
  end_date?: string;
}

export interface Visit {
  id: string;
  job_id: string;
  employee_id: string;
  scheduled_date: string;
  scheduled_time: string | null;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  started_at: string | null;
  completed_at: string | null;
  signature_storage_key: string | null;
  client_absent: boolean;
  client_absent_reason: string | null;
  pdf_storage_key: string | null;
  zip_storage_key: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  job?: Job;
  employee?: Employee;
  evidence_media?: EvidenceMedia[];
}

export interface VisitCreate {
  employee_id: string;
  scheduled_date: string;
  scheduled_time?: string;
  notes?: string;
}

export interface EvidenceMedia {
  id: string;
  visit_id: string;
  phase: "before" | "after";
  sequence: number;
  storage_key: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface Complaint {
  id: string;
  visit_id: string;
  client_id: string;
  status: "open" | "in_progress" | "resolved";
  reason: string;
  admin_notes: string | null;
  follow_up_date: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  visit?: Visit;
  client?: Client;
  media?: ComplaintMedia[];
}

export interface ComplaintCreate {
  reason: string;
}

export interface ComplaintUpdate {
  status?: string;
  admin_notes?: string;
  follow_up_date?: string;
}

export interface ComplaintMedia {
  id: string;
  complaint_id: string;
  sequence: number;
  storage_key: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
