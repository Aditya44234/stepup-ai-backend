export const COOKIE_NAMES = {
  SESSION: "stepup_session",
  REFRESH: "stepup_refresh",
} as const;

export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const REFRESH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
