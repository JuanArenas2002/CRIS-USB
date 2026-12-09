import { z } from 'zod';
import type { PublicationYear } from '@/domain/publications/publication';
import type { CollaborationMap, CountryPublication, RelationsRepository } from '@/domain/relations/relations';
import type { ApiGet } from '@/infrastructure/http/api-client';

// Contrato del BFF `/api/relations/countries?year=` (proyección de scripts/collaboration-source.ts).
export const mapSchema = z.object({
  year: z.number().int().nullable(),
  countries: z.array(
    z.object({
      iso2: z.string().regex(/^[A-Z]{2}$/),
      iso3: z.string(),
      isoNumeric: z.string().regex(/^\d{3}$/),
      country: z.string(),
      local: z.boolean(),
      publications: z.number(),
      citations: z.number(),
    }),
  ),
}) as unknown as z.ZodType<CollaborationMap>;

export const publicationsSchema = z.array(
  z.object({
    eid: z.string(),
    title: z.string(),
    year: z.number().int().nullable(),
    doi: z.string().nullable(),
    journal: z.string().nullable(),
    docType: z.string().nullable(),
    citations: z.number(),
    partners: z.array(z.string()),
  }),
) as unknown as z.ZodType<CountryPublication[]>;

export const byYearSchema = z.array(
  z.object({
    year: z.number().int(),
    nc: z.number().int(),
    dc: z.number().int(),
    intlNc: z.number().int(),
    intlDc: z.number().int(),
  }),
) as unknown as z.ZodType<PublicationYear[]>;

const yearQs = (year: number | null) => (year ? `?year=${year}` : '');

export function httpRelationsRepository(get: ApiGet): RelationsRepository {
  return {
    countries: (year, signal) => get(`/api/relations/countries${yearQs(year)}`, mapSchema, signal),
    byYear: (signal) => get('/api/relations/by-year', byYearSchema, signal),
    publications: (iso3, year, signal) =>
      get(`/api/relations/countries/${iso3}/publications${yearQs(year)}`, publicationsSchema, signal),
  };
}
