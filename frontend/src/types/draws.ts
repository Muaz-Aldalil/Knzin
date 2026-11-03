/**
 * Promotional Draws Domain Contracts & Types
 * Complies with Feature 003 spec, plan, and JSON contracts.
 */

export type DrawTier = 'hourly' | 'daily' | 'weekly' | 'monthly';

export type DrawExecutionType = 'automated_electronic' | 'live_broadcast';

export type DrawStatus = 'upcoming' | 'active' | 'locked' | 'completed';

export type PrizeCategory = 'cash' | 'merchandise';

export interface PrizeItem {
  title: string;
  description?: string | null;
  category: PrizeCategory;
  valuation_usd: number;
  display_iqd_label?: string | null;
  image_url: string;
}

export interface DrawTrackConfig {
  ribbon_shape: 'straight' | 'u_shaped';
  theme_color: 'blue' | 'green' | 'gold';
  display_pool_size: number;
  pointer_target_serial?: string | null;
}

export interface DrawItem {
  id: string;
  tier: DrawTier;
  execution_type: DrawExecutionType;
  title: string;
  status: DrawStatus;
  starts_at: string; // ISO 8601 UTC
  ends_at: string;   // ISO 8601 UTC
  concluded_at?: string | null;
  disappears_at?: string | null;
  winner_summary?: {
    winning_ticket_serial: string;
    masked_name: string;
  } | null;
  badge_label: string | null;
  broadcast_url?: string | null;
  total_eligible_tickets?: number;
  track_config?: DrawTrackConfig;
  server_seed_hash?: string | null;
  seed_committed_at?: string | null;
  server_seed_revealed?: string | null;
  seed_revealed_at?: string | null;
  seed_commitment_hash?: string | null;
  revealed_server_seed?: string | null;
  seed_commitment?: {
    server_seed_hash: string;
    committed_at: string;
  } | null;
  prize?: PrizeItem | null;
}

export interface ActiveDrawsData {
  server_time_utc: string; // ISO 8601 UTC reference timestamp
  draws: DrawItem[];
}

export interface ActiveDrawsResponse {
  status: 'success' | 'fail' | 'error';
  data: ActiveDrawsData;
  message?: string;
}

export interface ConcludedDrawWinner {
  winning_ticket_serial: string;
  masked_name: string;
  first_name?: string | null;
  avatar_url?: string | null;
  winner_avatar_url?: string | null;
  country_code?: string | null;
  governorate?: string | null;
  prize_delivered: boolean;
  selection_mode?: 'targeted' | 'random_real';
}

export interface ConcludedDrawItem {
  id: string;
  tier: DrawTier;
  title: string;
  concluded_at: string; // ISO 8601 UTC
  broadcast_replay_url?: string | null;
  server_seed_hash?: string | null;
  seed_committed_at?: string | null;
  server_seed_revealed?: string | null;
  seed_revealed_at?: string | null;
  seed_commitment_hash?: string | null;
  revealed_server_seed?: string | null;
  seed_verification?: {
    server_seed_hash: string;
    server_seed_revealed: string | null;
    revealed_at: string | null;
    verified?: boolean;
  } | null;
  prize?: {
    title: string;
    valuation_usd: number;
    display_iqd_label?: string | null;
    image_url: string;
  } | null;
  winner?: ConcludedDrawWinner | null;
}

export interface ConcludedDrawsData {
  draws: ConcludedDrawItem[];
}

export interface ConcludedDrawsResponse {
  status: 'success' | 'fail' | 'error';
  data: ConcludedDrawsData;
  message?: string;
}

export interface CountdownTimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLocked: boolean;
  totalSeconds: number;
}

export interface AdminBeltWinnerPayload {
  winning_ticket_serial: string;
  selection_mode: 'targeted' | 'random_real';
  masked_name: string;
  governorate: string;
  country_code: string;
  belt_spin_seconds?: number;
  prize_valuation_usd: number;
  prize_title_ar: string;
  prize_title_en: string;
}

export interface AdminBeltPoolData {
  draw_id: string;
  tier: DrawTier;
  total_slots: number;
  landing_index: number;
  belt_tickets: string[];
  winner: AdminBeltWinnerPayload;
}
