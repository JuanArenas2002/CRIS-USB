import { z } from 'zod';
import {
  authorSchema,
  pageSchema as investigatorsPageSchema,
  profileSchema as investigatorProfileSchema,
  statsSchema as investigatorStatsSchema,
} from '@/infrastructure/authors/http-author-repository';
import {
  centerSchema,
  detailSchema as centerDetailSchema,
} from '@/infrastructure/centers/http-center-repository';
import {
  detailSchema as groupDetailSchema,
  groupSchema,
  memberSchema,
} from '@/infrastructure/groups/http-group-repository';
import { catalogsSchema, newsSchema } from '@/infrastructure/news/news-api';
import { hitsSchema, profileSchema as orcidProfileSchema } from '@/infrastructure/orcid/orcid-client';
import { categorySchema, currentSchema, policySchema } from '@/infrastructure/privacy/privacy-api';
import { projectSchema } from '@/infrastructure/projects/http-project-repository';
import {
  pageSchema as publicationsPageSchema,
  statsSchema as publicationStatsSchema,
  yearsSchema,
} from '@/infrastructure/publications/http-publication-repository';
import {
  byYearSchema as relationsByYearSchema,
  mapSchema,
  publicationsSchema as countryPublicationsSchema,
} from '@/infrastructure/relations/http-relations-repository';

// ponytail: staffing y trajectory están inline en http-group-repository.ts (no exportables sin tocar su
// lógica). Se replican aquí; si cambian allí, esta copia hay que actualizarla.
const staffingSchema = z.array(
  z.object({
    groupId: z.number().int(),
    contracted: z.number().int(),
    bySite: z.record(z.string(), z.number().int()),
  }),
);
const trajectorySchema = z.array(
  z.object({
    convocation: z.string(),
    year: z.number().int().nullable(),
    counts: z.record(z.string(), z.number().int()),
    groups: z.array(z.object({ id: z.number().int(), name: z.string(), category: z.string() })),
  }),
);

/** Endpoint.id → esquema Zod con el que el cliente valida su respuesta. */
export const ENDPOINT_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  '/api/investigators': investigatorsPageSchema,
  '/api/investigators/stats': investigatorStatsSchema,
  // Sin consumidor: el cliente lo valida con z.array(authorSchema) inline; se construye igual.
  '/api/investigators/featured': z.array(authorSchema),
  '/api/investigators/{id}': investigatorProfileSchema,
  '/api/groups': z.array(groupSchema),
  '/api/groups/staffing': staffingSchema,
  '/api/groups/trajectory': trajectorySchema,
  '/api/groups/{id}': groupDetailSchema,
  '/api/groups/{id}/members': z.array(memberSchema),
  '/api/centers': z.array(centerSchema),
  '/api/centers/{id}': centerDetailSchema,
  '/api/projects': z.array(projectSchema),
  '/api/projects/{id}': projectSchema,
  '/api/publications': publicationsPageSchema,
  '/api/publications/stats': publicationStatsSchema,
  '/api/publications/by-year': yearsSchema,
  '/api/relations/countries': mapSchema,
  '/api/relations/countries/{iso3}/publications': countryPublicationsSchema,
  // Sin consumidor: el repositorio sí tiene su esquema.
  '/api/relations/by-year': relationsByYearSchema,
  '/api/orcid/{iD}': orcidProfileSchema,
  '/api/orcid/search': hitsSchema,
  '/news-api/news': z.array(newsSchema),
  '/news-api/news/{slug}': newsSchema,
  '/news-api/news/catalogs': catalogsSchema,
  '/news-api/privacy/policies': z.array(currentSchema),
  '/news-api/privacy/policies/{kind}/{version}': policySchema,
  '/news-api/privacy/cookie-categories': z.array(categorySchema),
};
