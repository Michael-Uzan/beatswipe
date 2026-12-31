export const PLACES_FETCH = {
  sparqlUrl: 'https://query.wikidata.org/sparql',
  wikidataApiUrl: 'https://www.wikidata.org/w/api.php',
  wikidataPageUrl: 'https://www.wikidata.org/wiki/',
  osrmUrl: 'https://router.project-osrm.org/route/v1/driving/',
  wikidataIntervalMs: 1100,
  osrmIntervalMs: 1100,
  // The public demo servers can take far longer than the app default.
  timeoutMs: 30_000,
  retryDelaysMs: [5000, 20_000, 60_000],
  entitiesPerRequest: 40,
  roadBatch: 20,
  minStraightKm: 40,
  maxStraightKm: 600,
  detourRatio: 1.6,
  lengthDisagreement: 0.05,
} as const;
