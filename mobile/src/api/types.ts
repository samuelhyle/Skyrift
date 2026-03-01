export type Feed = {
  generated_at: string;
  lat: number;
  lon: number;
  aurora_probability: number;
  kp_index: number;
  cloud_cover: number;
  best_window: { start: string; end: string };
  direction_deg: number;
  elevation_deg: number;
  summary: string;
};

export type Quest = {
  id: number;
  day: string;
  title: string;
  description: string;
  points: number;
};

export type LeaderboardRow = {
  rank: number;
  user_id: number;
  display_name: string;
  points: number;
};

export type Board = {
  scope: string;
  day: string;
  label: string;
  rows: LeaderboardRow[];
};

export type UserProfile = {
  id: number;
  email: string;
  display_name: string;
  city: string;
  country: string;
  squad_id: number | null;
  created_at: string;
};

export type Squad = {
  id: number;
  name: string;
  join_code: string;
  owner_user_id: number;
  created_at: string;
};
