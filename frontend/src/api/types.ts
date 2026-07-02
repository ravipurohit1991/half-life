export interface UserPublic {
  id: number;
  email: string;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
  user: UserPublic;
}

export interface Belief {
  id: number;
  statement: string;
  category: string;
  confidence: number;
  evidence: string;
  source_url: string | null;
  cadence_days: number;
  created_at: string;
  updated_at: string;
  next_review_at: string;
  outcome: boolean | null;
  resolved_at: string | null;
  review_count: number;
}

export interface Review {
  id: number;
  confidence: number;
  note: string;
  resolved: boolean;
  created_at: string;
}

export interface BucketPoint {
  confidence: number;
  actual: number;
  count: number;
}

export interface CalibrationPoint {
  label: string;
  confidence: number;
  outcome: boolean;
}

export interface DecayPoint {
  label: string;
  age_days: number;
  confidence: number;
}

export interface Stats {
  total_beliefs: number;
  open_beliefs: number;
  resolved_beliefs: number;
  stale_beliefs: number;
  avg_confidence: number;
  calibration: BucketPoint[];
  calibration_by_belief: CalibrationPoint[];
  decay: DecayPoint[];
  categories: Record<string, number>;
}

export interface BeliefCreate {
  statement: string;
  category: string;
  confidence: number;
  evidence?: string;
  source_url?: string | null;
  cadence_days: number;
}

export interface BeliefUpdate {
  statement?: string;
  category?: string;
  evidence?: string;
  source_url?: string | null;
  cadence_days?: number;
}

export interface ReviewCreate {
  confidence: number;
  note?: string;
}

export interface ReviewResolve {
  outcome: boolean;
  confidence: number;
  note?: string;
}