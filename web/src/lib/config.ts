export const APP_CONFIG = {
  maxQuestions: 6,

  candidatePoolLimit: 2000,
  hydrateMaxGamesPerSession: 60,
  hydrateMaxIdsPerRequest: 20,
  hydrateMaxRequestsPerSession: 3,

  cache: {
    searchTtlMs: 24 * 60 * 60 * 1000,
    detailsTtlMs: 30 * 24 * 60 * 60 * 1000,
  },

  weightCeilings: {
    simple: 2.2,
    medium: 2.8,
    mediumRelaxedBump: 0.3,
  },
} as const;

export type AppConfig = typeof APP_CONFIG;
