import type { Core } from '@strapi/strapi';

import type {
  TLibraryDesign,
  TLibraryEmail,
  TLiquidTemplatesExtension,
  TSendContext,
  TSendResult,
  TTemplateSavedEvent,
  TTransport,
} from '../extensions/types';
import { PLUGIN_ID } from '../utils/constants';
import type { TRenderLimits, TRenderOptions } from '../utils/render';
import { DEFAULT_BRAND, derivedColors, type TBrandService } from './brand';

/**
 * Version of the extension API. It only goes up when something is added;
 * a change that breaks extensions needs a major release of the plugin.
 */
export const EXTENSIONS_API_VERSION = 2;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

const extensions = ({ strapi }: { strapi: Core.Strapi }) => {
  // Registration order is kept: hooks run in that order
  const registered = new Map<string, TLiquidTemplatesExtension>();

  const log = (level: 'info' | 'warn' | 'error', message: string) =>
    strapi.log[level](`[${PLUGIN_ID}] ${message}`);

  /** Calls a hook on every extension that has it; errors are logged and ignored */
  const runSafely = async <K extends keyof TLiquidTemplatesExtension>(
    hook: K,
    call: (extension: TLiquidTemplatesExtension) => unknown
  ) => {
    for (const extension of [...registered.values()]) {
      if (typeof extension[hook] !== 'function') continue;
      try {
        await call(extension);
      } catch (error) {
        log(
          'error',
          `Extension "${extension.name}" failed in ${String(hook)}: ${errorMessage(error)}`
        );
      }
    }
  };

  const service = {
    apiVersion: EXTENSIONS_API_VERSION,

    /**
     * Registers an extension and returns a function that unregisters it.
     * Call it from your plugin's `bootstrap`.
     */
    register(extension: TLiquidTemplatesExtension): () => void {
      if (!extension || typeof extension.name !== 'string' || extension.name.trim() === '') {
        throw new Error(`[${PLUGIN_ID}] An extension needs a name`);
      }
      if (registered.has(extension.name)) {
        throw new Error(
          `[${PLUGIN_ID}] An extension named "${extension.name}" is already registered`
        );
      }
      if (extension.transport) {
        const current = [...registered.values()].find((other) => other.transport);
        if (current) {
          throw new Error(
            `[${PLUGIN_ID}] Only one transport can be registered; "${current.name}" already registers one`
          );
        }
      }

      registered.set(extension.name, extension);
      log('info', `Extension "${extension.name}" registered`);

      return () => service.unregister(extension.name);
    },

    /** Removes an extension; does nothing if it isn't registered */
    unregister(name: string) {
      if (registered.delete(name)) {
        log('info', `Extension "${name}" unregistered`);
      }
    },

    /** Names of the registered extensions, in registration order */
    list(): string[] {
      return [...registered.keys()];
    },

    /** The registered transport, or null when emails go through the Strapi email plugin */
    getTransport(): TTransport | null {
      return [...registered.values()].find((extension) => extension.transport)?.transport ?? null;
    },

    /** Runs every `beforeSend`. Errors are not caught: they abort the send. */
    async runBeforeSend(context: TSendContext) {
      for (const extension of [...registered.values()]) {
        await extension.beforeSend?.(context);
      }
    },

    async runAfterSend(context: TSendContext, result: TSendResult) {
      await runSafely('afterSend', (extension) => extension.afterSend?.(context, result));
    },

    async runOnSendError(context: TSendContext, error: unknown) {
      await runSafely('onSendError', (extension) => extension.onSendError?.(context, error));
    },

    async emitTemplateSaved(event: TTemplateSavedEvent) {
      await runSafely('onTemplateSaved', (extension) => extension.onTemplateSaved?.(event));
    },

    /**
     * Merges the extra templates of every extension (later registrations win).
     * An extension that throws is skipped; values that aren't strings are dropped.
     */
    async resolveTemplates(): Promise<Record<string, string>> {
      const templates: Record<string, string> = {};

      await runSafely('resolveTemplates', async (extension) => {
        const resolved = await extension.resolveTemplates?.();
        if (!resolved || typeof resolved !== 'object') return;

        for (const [name, body] of Object.entries(resolved)) {
          if (typeof body === 'string') {
            templates[name] = body;
          } else {
            log(
              'warn',
              `Extension "${extension.name}" returned a non-string template "${name}"; ignored`
            );
          }
        }
      });

      return templates;
    },

    /**
     * Collects the templates and layouts extensions add to the template library,
     * each template tagged with the extension's name as `source`.
     */
    async resolveLibrary(): Promise<{
      designs: Array<TLibraryDesign & { source: string }>;
      emails: Array<TLibraryEmail & { source: string }>;
    }> {
      const designs: Array<TLibraryDesign & { source: string }> = [];
      const emails: Array<TLibraryEmail & { source: string }> = [];

      await runSafely('library', async (extension) => {
        const contribution = await extension.library?.();
        if (!contribution || typeof contribution !== 'object') return;

        for (const design of contribution.designs ?? []) {
          designs.push({ ...design, source: extension.name });
        }
        for (const email of contribution.emails ?? []) {
          emails.push({ ...email, source: extension.name });
        }
      });

      return { designs, emails };
    },

    /** Brand settings, extra templates and the configured render limits, for every render */
    async getRenderOptions(): Promise<TRenderOptions> {
      const limits = strapi.config.get(`plugin::${PLUGIN_ID}.renderLimits`, {}) as TRenderLimits;

      let brand: unknown = {
        ...DEFAULT_BRAND,
        ...derivedColors(DEFAULT_BRAND.color),
      };
      try {
        brand = await (strapi.plugin(PLUGIN_ID).service('brand') as TBrandService).getGlobals();
      } catch (error) {
        log('error', `Could not read the brand settings: ${errorMessage(error)}`);
      }

      return { templates: await service.resolveTemplates(), limits, globals: { BRAND: brand } };
    },
  };

  return service;
};

export type TExtensionsService = ReturnType<typeof extensions>;

export { extensions };
