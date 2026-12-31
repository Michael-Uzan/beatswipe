import { z } from 'zod';

const binding = z.object({ value: z.string() });

const lastSegment = binding.transform(({ value }) => value.split(/[/#]/).pop() ?? '');

const capitalBinding = z.object({
  country: lastSegment,
  countryLabel: binding,
  city: lastSegment,
  cityLabel: binding,
  rank: lastSegment,
  lat: binding,
  lon: binding,
});

export const sparqlSchema = z.object({
  results: z.object({
    bindings: z.array(
      capitalBinding.transform(({ country, countryLabel, city, cityLabel, rank, lat, lon }) => {
        const label = cityLabel.value;
        const countryName = countryLabel.value;
        const latitude = Number(lat.value);
        const longitude = Number(lon.value);

        return {
          country,
          countryLabel: countryName,
          city,
          label,
          rank,
          lat: latitude,
          lon: longitude,
        };
      }),
    ),
  }),
});

export type CapitalRow = z.infer<typeof sparqlSchema>['results']['bindings'][number];

const claimSchema = z.object({
  rank: z.string(),
  mainsnak: z.object({ datavalue: z.object({ value: z.unknown() }).optional() }),
});

const entitySchema = z.object({
  id: z.string(),
  labels: z.record(z.string(), z.object({ value: z.string() })),
  claims: z.record(z.string(), z.array(claimSchema)),
});

export type WikidataEntity = z.infer<typeof entitySchema>;

export const entitiesSchema = z.object({ entities: z.record(z.string(), entitySchema) });

export const quantityClaimSchema = z.object({
  rank: z.string(),
  mainsnak: z.object({
    datavalue: z.object({ value: z.object({ amount: z.string(), unit: z.string() }) }).optional(),
  }),
});

export type WikidataClaim = z.infer<typeof quantityClaimSchema>;

export const coordinateSchema = z.object({ latitude: z.number(), longitude: z.number() });

export const routeSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        distance: z.number(),
        legs: z.array(z.object({ steps: z.array(z.object({ mode: z.string() })).default([]) })),
      }),
    )
    .optional(),
});
