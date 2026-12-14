import { useCallback } from 'react';
import { useIntl, type PrimitiveType } from 'react-intl';

import { getTranslation } from '../utils/getTranslation';

/** Returns a function that formats one of the plugin's translations */
const useMessage = () => {
  const { formatMessage } = useIntl();

  return useCallback(
    (id: string, values?: Record<string, PrimitiveType>) =>
      formatMessage({ id: getTranslation(id) }, values),
    [formatMessage]
  );
};

export { useMessage };
