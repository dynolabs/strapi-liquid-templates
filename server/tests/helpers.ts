import { vi } from 'vitest';

import services from '../src/services';
import { LIQUID_BASE_TEMPLATE_UID, LIQUID_TEMPLATE_UID } from '../src/utils/constants';

type TRow = Record<string, any>;

type TMockOptions = {
  templates?: TRow[];
  baseTemplates?: TRow[];
  /** Value of the users-permissions `email` store key */
  coreTemplates?: Record<string, any>;
  /** The Strapi email plugin's send; null = plugin not installed */
  emailSend?: ((message: unknown) => unknown) | null;
  config?: Record<string, unknown>;
};

const matches = (row: TRow, where: TRow = {}) =>
  Object.entries(where).every(([key, value]) => String(row[key]) === String(value));

/**
 * A minimal `strapi` object: the plugin's services, a query engine over arrays,
 * the users-permissions store, the email plugin and the logger.
 */
export const createStrapiMock = (options: TMockOptions = {}) => {
  const tables: Record<string, TRow[]> = {
    [LIQUID_TEMPLATE_UID]: options.templates ?? [],
    [LIQUID_BASE_TEMPLATE_UID]: options.baseTemplates ?? [],
  };
  let storeValue = options.coreTemplates;
  const otherStores: Record<string, unknown> = {};
  const emailSend =
    options.emailSend === null ? null : vi.fn(options.emailSend ?? (async () => undefined));

  const instances: Record<string, any> = {};

  const strapi: any = {
    log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    config: {
      get: (path: string, fallback?: unknown) => options.config?.[path] ?? fallback,
    },
    db: {
      query: (uid: string) => ({
        findOne: async ({ where }: { where: TRow }) => {
          const row = tables[uid]?.find((item) => matches(item, where));
          if (!row) return null;
          const baseTemplate =
            row.baseTemplate !== undefined && typeof row.baseTemplate !== 'object'
              ? tables[LIQUID_BASE_TEMPLATE_UID].find((base) => base.id === row.baseTemplate)
              : row.baseTemplate;
          return { ...row, baseTemplate: baseTemplate ?? null };
        },
        create: async ({ data }: { data: TRow }) => {
          const row = {
            id: tables[uid].length + 1,
            documentId: `doc${tables[uid].length + 1}`,
            ...data,
          };
          tables[uid].push(row);
          return row;
        },
        update: async ({ data, where }: { data: TRow; where: TRow }) => {
          const row = tables[uid].find((item) => matches(item, where));
          if (!row) return null;
          Object.assign(row, data);
          return row;
        },
        delete: async ({ where }: { where: TRow }) => {
          const index = tables[uid].findIndex((item) => matches(item, where));
          if (index === -1) return null;
          return tables[uid].splice(index, 1)[0];
        },
      }),
    },
    // users-permissions' `email` key is the core templates; other keys are kept by name
    store: ({ name }: { name?: string } = {}) => ({
      get: async ({ key }: { key: string }) =>
        name === 'users-permissions' && key === 'email'
          ? storeValue
          : otherStores[`${name}:${key}`],
      set: async ({ key, value }: { key: string; value: unknown }) => {
        if (name === 'users-permissions' && key === 'email') {
          storeValue = value as Record<string, any>;
        } else {
          otherStores[`${name}:${key}`] = value;
        }
      },
    }),
    plugin: (name: string) => {
      if (name === 'email') {
        return emailSend ? { service: () => ({ send: emailSend }) } : undefined;
      }
      if (name !== 'liquid-templates') return undefined;
      return {
        service: (serviceName: string) => {
          instances[serviceName] ??= (services as Record<string, any>)[serviceName]({ strapi });
          return instances[serviceName];
        },
      };
    },
    get: () => ({ transform: (_uid: string, params: unknown) => params }),
  };

  return {
    strapi,
    emailSend,
    getStoreValue: () => storeValue,
    service: (name: string) => strapi.plugin('liquid-templates').service(name),
  };
};
