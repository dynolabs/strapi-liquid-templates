import { useCallback, useEffect, useState } from 'react';

import { useStrapiApp } from '@strapi/strapi/admin';

/** The admin ID of Liquid Email Templates Pro, a separate plugin */
export const PRO_PLUGIN_ID = 'liquid-templates-pro';

const UTM = 'utm_source=liquid-templates&utm_medium=admin';

export const PRO_URLS = {
  product: `https://dovespire.com/products/liquid-templates-pro?${UTM}`,
  docs: `https://dovespire.com/docs/liquid-templates-pro?${UTM}`,
};

const STORAGE_KEY = 'liquid-templates:hide-pro-menu';
const CHANGE_EVENT = 'liquid-templates:pro-menu-change';

const readHidden = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * Whether to show the Pro section in the side menu.
 * It is hidden when Liquid Email Templates Pro is installed, or when the user hid it.
 * The choice is kept in this browser only; nothing is sent anywhere.
 */
export const useProPromo = () => {
  const getPlugin = useStrapiApp('LiquidTemplates', (state) => state.getPlugin);
  const proInstalled = Boolean(getPlugin(PRO_PLUGIN_ID));
  const [hidden, setHiddenState] = useState(readHidden);

  useEffect(() => {
    const sync = () => setHiddenState(readHidden());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setHidden = useCallback((value: boolean) => {
    try {
      if (value) window.localStorage.setItem(STORAGE_KEY, 'true');
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked; the menu then stays as it is.
    }
    setHiddenState(value);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { proInstalled, hidden, showInMenu: !proInstalled && !hidden, setHidden };
};
