export type Role = "CANDIDATE" | "RECRUITER" | "ADMIN";

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface UserRef {
  id: number;
  alias: string;
  email: string;
  phone: string | null;
  title: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
}

export interface User {
  alias: string;
  email: string;
  phone: string | null;
  title: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  profile_image: string | null;
  nid: string | null;
  user_type: Role;
  city: string | null;
  state: string | null;
  country: string | null;
  zip_code: string | null;
  address: string | null;
  created_by: UserRef | null;
  updated_by: UserRef | null;
  created_at: string;
  updated_at: string;
}

export interface Company {
  alias: string;
  company_name: string | null;
  industry: string;
  company_size: string | null;
  description: string | null;
  website_url: string | null;
  location: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  hiring_status: string | null;
  remote_option: string | null;
  benefits_offered: string[];
  logo: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  tax_id: string | null;
  registration_number: string | null;
  legal_status: string;
  created_at: string;
  updated_at: string;
  created_by: UserRef | null;
  updated_by: UserRef | null;
}

export interface Department {
  id: number;
  company: string;
  name: string;
  description: string | null;
}

export interface CompanyLocation {
  id: number;
  company: string;
  city: string;
  state: string | null;
  country: string;
  postal_code: string | null;
}

export interface CompanyDocument {
  alias: string;
  company: string;
  document_type: string;
  document: string;
  created_at: string;
  updated_at: string;
  created_by: UserRef | null;
}

export interface PipelineStage {
  alias: string;
  name: string;
  stage_type: string;
  order: number;
}

export interface Pipeline {
  alias: string;
  company: string;
  name: string;
  is_default: boolean;
  stages: PipelineStage[];
  created_at: string;
  updated_at: string;
}

export interface Job {
  alias: string;
  company: string;
  company_name: string | null;
  department: number | null;
  pipeline: string;
  title: string;
  description: string;
  requirements: string;
  skills: string[];
  location: string;
  employment_type: string;
  experience_level: string;
  remote_option: string;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  vacancies: number;
  status: string;
  deadline: string | null;
  is_accepting: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateFile {
  alias: string;
  file_type: string;
  original_name: string;
  size: number;
  download_url: string;
  created_at: string;
}

export interface Application {
  alias: string;
  job: string;
  job_title: string;
  company_name: string | null;
  candidate: UserRef;
  resume_file: CandidateFile;
  cover_letter: string;
  source: string;
  stage: PipelineStage;
  status: string;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationEvent {
  alias: string;
  from_stage: string | null;
  to_stage: string;
  status: string;
  note: string;
  created_by: UserRef | null;
  created_at: string;
}

export interface Interview {
  alias: string;
  application: string;
  job_title: string;
  title: string;
  interview_type: string;
  scheduled_at: string;
  duration_minutes: number;
  ends_at: string;
  location: string;
  meeting_link: string;
  // Only for recruiters and admins:
  interviewers?: string[];
  status: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Criterion {
  name: string;
  score: number;
  comment: string;
}

export interface Scorecard {
  alias: string;
  application: string;
  interview: string | null;
  reviewer: UserRef | null;
  recommendation: string;
  comments: string;
  criteria: Criterion[];
  average_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  alias: string;
  notification_type: string;
  title: string;
  message: string;
  application: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface Overview {
  applications: number;
  applications_by_status: Record<string, number>;
  applications_by_source: Record<string, number>;
  average_days_to_hire: number | null;
  jobs_by_status: Record<string, number>;
  upcoming_interviews: number;
}

export interface FunnelStage {
  alias: string;
  name: string;
  stage_type: string;
  current: number;
  reached: number;
  dropped: number;
}

export interface JobFunnel {
  job: string;
  title: string;
  applications: number;
  stages: FunnelStage[];
}
