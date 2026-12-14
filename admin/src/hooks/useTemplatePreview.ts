import { useEffect, useRef, useState } from 'react';

import { useAPIErrorHandler, useFetchClient, type FetchError } from '@strapi/strapi/admin';

import { PLUGIN_ID } from '../pluginId';
import { isJsonObject } from '../utils/schema';
import { useMessage } from './useMessage';

const PREVIEW_DELAY = 300;

type TBaseTemplate = { referenceId: string; bodyHtml?: string | null } | null | undefined;

type TPreviewInput = {
  bodyHtml?: string;
  sampleData?: string | null;
  baseTemplate?: TBaseTemplate;
};

/**
 * Renders the template preview on the server. Requests wait until typing
 * pauses, replies to older requests are ignored, and errors are returned for
 * display next to the preview (the last good preview stays visible).
 */
const useTemplatePreview = ({ bodyHtml, sampleData, baseTemplate }: TPreviewInput) => {
  const { post } = useFetchClient();
  const { formatAPIError } = useAPIErrorHandler();
  const getMessage = useMessage();

  const [html, setHtml] = useState('');
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const baseReferenceId = baseTemplate?.referenceId;
  const baseBodyHtml = baseTemplate?.bodyHtml;

  useEffect(() => {
    const requestId = ++latestRequest.current;

    if (!bodyHtml) {
      setHtml('');
      setError(null);
      return;
    }

    if (!isJsonObject(sampleData)) {
      setError(getMessage('input.sampleData.error'));
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await post<{ html: string }>(`/${PLUGIN_ID}/html`, {
          template: bodyHtml,
          sampleData: sampleData || null,
          baseTemplate: baseReferenceId
            ? { referenceId: baseReferenceId, bodyHtml: baseBodyHtml ?? '' }
            : null,
        });

        if (requestId === latestRequest.current) {
          setHtml(data.html);
          setError(null);
        }
      } catch (err) {
        if (requestId === latestRequest.current) {
          setError(formatAPIError(err as FetchError));
        }
      }
    }, PREVIEW_DELAY);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyHtml, sampleData, baseReferenceId, baseBodyHtml]);

  return { html, error };
};

export { useTemplatePreview };
