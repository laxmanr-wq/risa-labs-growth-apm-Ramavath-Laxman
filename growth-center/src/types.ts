export interface CampaignMetric {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  target_audience: string;
  objective: string;
  owner_name: string;
  status: string;
  budget_cap_inr: number;
  added_spend_inr?: number;
  added_leads?: number;
  added_registrations?: number;
  added_confirmed?: number;
  added_visitors?: number;
  notes: string;
  isVirtual?: boolean;
  isCustom?: boolean;
  sponsor_activations: string[];
  impressions: number;
  clicks: number;
  sessions: number;
  reg_starts: number;
  spend_inr: number;
  leads: number;
  registrations: number;
  confirmed: number;
  cancelled: number;
  waitlisted: number;
  visitors: number;
  opt_outs: number;
  email_sent: number;
  email_opened: number;
  cpa: number;
  cpr: number;
  ctr: number;
  leadToRegRate: number;
  leadToVisitorRate: number;
  confirmedToVisitorRate: number;
  optOutRate: number;
  recommendation: 'SCALE' | 'CHANGE' | 'STOP' | 'CAPTURE' | 'MONITOR';
  recommendation_reason: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  campaign_id: string;
  campaign_name: string;
  owner_name: string;
  deadline: string;
  status: 'todo' | 'in_progress' | 'done' | 'blocked';
  priority: 'P0' | 'P1' | 'P2';
  expected_impact: string;
  source: string;
  created_at: string;
}

export interface DashboardData {
  event: {
    event_name: string;
    history_start: string;
    history_end: string;
    event_starts_at: string;
    event_ends_at: string;
  };
  asOfDate: string;
  attribution: string;
  dedup_stats: Record<string, number>;
  excluded_non_external: { internal: number; staff: number; test: number };
  target: {
    effective_at: string;
    identified_external_people_goal: number;
    registration_goal: number;
    unique_external_visitors_goal: number;
    marketing_budget_inr: number;
    target_version: string;
  };
  summary: {
    impressions: number;
    clicks: number;
    sessions: number;
    reg_starts: number;
    identified_external_people: number;
    registrations: number;
    confirmed: number;
    cancelled: number;
    waitlisted: number;
    interested: number;
    verified_external_visitors: number;
    registered_visitors: number;
    walk_in_visitors: number;
    day1_visitors: number;
    day2_visitors: number;
    repeat_both_days: number;
    scanner_visitors: number;
    manual_visitors: number;
    denied_external_checkins: number;
    pending_unverified_checkins: number;
    opt_outs: number;
    total_spend_inr: number;
    budget_remaining_inr: number;
    blended_cpa_inr: number;
    lead_to_reg_rate: number;
    reg_to_visitor_rate: number;
    confirmed_show_rate: number;
    visitor_gap: number;
    registration_gap: number;
  };
  interaction_people: Record<string, number>;
  campaigns: CampaignMetric[];
  daily_series: Array<{
    date: string;
    spend: number;
    impressions: number;
    clicks: number;
    reg_starts: number;
    leads: number;
    registrations: number;
  }>;
  tasks: TaskItem[];
  audit_log: Array<{ timestamp: string; actor: string; action: string; detail: string }>;
}

export interface SponsorData {
  asOfDate: string;
  target: {
    qualified_brands_goal: number;
    confirmed_partnerships_goal: number;
    target_version: string;
  };
  summary: {
    total_brands: number;
    total_interactions: number;
    qualified_brands: number;
    qual_breakdown: Record<string, number>;
    total_opportunities: number;
    confirmed_partnerships: number;
    stage_breakdown: Record<string, number>;
    proposed_value_inr: number;
    confirmed_value_inr: number;
    deals_gap: number;
  };
  campaigns: Array<{
    sponsor_campaign_id: string;
    campaign_name: string;
    channel: string;
    owner_name: string;
    touches: number;
    brands_touched: number;
    qualified_brands: number;
    opportunities: number;
    confirmed_deals: number;
    proposed_value_inr: number;
    confirmed_value_inr: number;
    conversion_note: string;
  }>;
  opportunities: Array<{
    opportunity_id: string;
    opportunity_name: string;
    brand_name: string;
    originating_campaign_name: string;
    support_type: string;
    stage: string;
    proposed_value_inr: number;
    confirmed_value_inr: number;
    owner_name: string;
    notes: string;
  }>;
  activations: Array<{
    activation_id: string;
    brand_name: string;
    opportunity_name: string;
    attendee_campaign_name: string;
    attendee_campaign_id: string;
    activation_note: string;
    linked_at: string;
  }>;
}

export interface ProposedAction {
  id: string;
  type: string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: string;
  evidence?: string[];
  assumptions?: string[];
  confidence?: string;
  proposedActions?: ProposedAction[];
  executedIds?: string[];
}
