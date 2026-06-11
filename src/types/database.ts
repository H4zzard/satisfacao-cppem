export type BrandType = "concursos" | "colegio";
export type SurveyType = "nps" | "csat" | "stars" | "mista";
export type QuestionType =
  | "nps_0_10"
  | "stars_1_5"
  | "csat_1_5"
  | "text"
  | "multiple_choice"
  | "yes_no";

export interface BusinessUnit {
  id: string;
  name: string;
  slug: string;
  brand_type: BrandType;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  business_unit_id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Survey {
  id: string;
  business_unit_id: string;
  product_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  survey_type: SurveyType;
  audience: string | null;
  public_url: string | null;
  is_active: boolean;
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
}

export interface SurveyQuestion {
  id: string;
  survey_id: string;
  question_text: string;
  question_type: QuestionType;
  scale_min: number | null;
  scale_max: number | null;
  options: string[] | null;
  is_required: boolean;
  order_index: number;
  created_at: string;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  business_unit_id: string | null;
  product_id: string | null;
  respondent_name: string | null;
  respondent_email: string | null;
  respondent_phone: string | null;
  respondent_type: string | null;
  submitted_at: string;
  user_agent: string | null;
  source: string | null;
}

export interface SurveyAnswer {
  id: string;
  response_id: string;
  question_id: string;
  numeric_value: number | null;
  text_value: string | null;
  choice_value: string | null;
  created_at: string;
}

export interface SurveySummary {
  survey_id: string;
  survey_name: string;
  business_unit_id: string;
  product_id: string | null;
  survey_type: SurveyType;
  total_scored: number;
  promoters_count: number;
  neutrals_count: number;
  detractors_count: number;
  promoters_pct: number | null;
  neutrals_pct: number | null;
  detractors_pct: number | null;
  nps_score: number | null;
  csat_score: number | null;
  average_stars: number | null;
}
