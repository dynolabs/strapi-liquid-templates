import type { Core } from '@strapi/strapi';

import { LIQUID_BASE_TEMPLATE_UID, LIQUID_TEMPLATE_UID } from './utils/constants';

const MODELS = [LIQUID_TEMPLATE_UID, LIQUID_BASE_TEMPLATE_UID];

type TContentTypes = Record<string, { options?: { draftAndPublish?: boolean } }>;

const hasDraftAndPublish = (contentType?: { options?: { draftAndPublish?: boolean } }) =>
  contentType?.options?.draftAndPublish === true;

/**
 * Draft & Publish was turned off for the plugin's content types. When that
 * happens, Strapi deletes every row with no `publishedAt` before the schema
 * sync. Older versions of the plugin could leave such rows (draft copies made
 * by the Strapi 5 migration, or rows created without `publishedAt`), so before
 * that: keep the most recently updated row of each document and mark it as
 * published, and remove its older copies.
 */
/** Removes the join-table rows that point to the given rows of a model */
const deleteRelationLinks = async (strapi: Core.Strapi, uid: string, ids: number[]) => {
  const connection = strapi.db.getConnection();

  for (const model of strapi.db.metadata.values()) {
    for (const attribute of Object.values(model.attributes) as any[]) {
      const joinTable = attribute?.joinTable;
      if (!joinTable?.name) continue;

      if (model.uid === uid && joinTable.joinColumn?.name) {
        await connection(joinTable.name).whereIn(joinTable.joinColumn.name, ids).delete();
      }
      if (attribute.target === uid && joinTable.inverseJoinColumn?.name) {
        await connection(joinTable.name).whereIn(joinTable.inverseJoinColumn.name, ids).delete();
      }
    }
  }
};

const keepLatestRows = async (strapi: Core.Strapi, uid: string) => {
  // The query layer can't be used yet: it already uses the new models, so the
  // columns are read and written directly.
  const { tableName } = strapi.db.metadata.get(uid);
  const connection = strapi.db.getConnection();

  const rows = (await connection(tableName).select(
    'id',
    'document_id',
    'published_at',
    'updated_at'
  )) as Array<{
    id: number;
    document_id: string | null;
    published_at: string | number | Date | null;
    updated_at: string | number | Date | null;
  }>;

  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.document_id ?? `id:${row.id}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  for (const group of groups.values()) {
    if (group.every((row) => row.published_at !== null)) continue;

    const [latest, ...older] = [...group].sort(
      (a, b) =>
        new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime() ||
        Number(b.published_at !== null) - Number(a.published_at !== null) ||
        b.id - a.id
    );

    if (latest.published_at === null) {
      await connection(tableName)
        .where({ id: latest.id })
        .update({ published_at: latest.updated_at ?? new Date() });
    }
    if (older.length > 0) {
      const ids = older.map((row) => row.id);
      await deleteRelationLinks(strapi, uid, ids);
      await connection(tableName).whereIn('id', ids).delete();
    }

    strapi.log.info(
      `[liquid-templates] Kept the latest version of ${uid} ${latest.document_id ?? latest.id}` +
        (older.length ? ` and removed ${older.length} older cop${older.length === 1 ? 'y' : 'ies'}` : '')
    );
  }
};

const register = ({ strapi }: { strapi: Core.Strapi }) => {
  const handler = async ({
    oldContentTypes,
    contentTypes,
  }: {
    oldContentTypes?: TContentTypes;
    contentTypes: TContentTypes;
  }) => {
    for (const uid of MODELS) {
      if (hasDraftAndPublish(oldContentTypes?.[uid]) && !hasDraftAndPublish(contentTypes[uid])) {
        await keepLatestRows(strapi, uid);
      }
    }
  };

  // The handlers of this hook run in parallel, and Strapi's own "delete
  // unpublished rows" handler is registered before plugins. So the handlers
  // registered so far are wrapped to start only once this one is done.
  const hook = strapi.hook('strapi::content-types.beforeSync');
  const handlers = hook.getHandlers?.();

  if (!Array.isArray(handlers)) {
    hook.register(handler);
    return;
  }

  const earlier = handlers.splice(0, handlers.length);
  handlers.push(async (context: Parameters<typeof handler>[0]) => {
    await handler(context);
    await Promise.all(earlier.map((earlierHandler) => earlierHandler(context)));
  });
};

export default register;
