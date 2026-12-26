
export const APP_CONFIG = {
  name: "The Common Room",
  description: "Should be cooperative but will probably become competetive hehe",
  timezone: "America/Denver",
  version: "0.1.0",
} as const;

export const FEATURES = {
  dailyPlay: true,
  unlimitedPlay: false,
  leaderboards: true,
  cooperativeProgress: true,
  activityFeed: false,
} as const;
