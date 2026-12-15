import { getTranslation } from './utils/getTranslation';
import { PLUGIN_ID } from './pluginId';
import { Initializer } from './components/Initializer';
import { PluginIcon } from './components/PluginIcon';
import { prefixPluginTranslations } from './utils/prefixPluginTranslations';
import { PERMISSIONS } from './permissions';
import { SideNavBar } from './components/SideNavBar';
import { EXTENSIONS_API_VERSION, INJECTION_ZONES } from './extensions';

export default {
  register(app: any) {
    app.addMenuLink({
      to: `plugins/${PLUGIN_ID}`,
      icon: PluginIcon,
      intlLabel: {
        id: getTranslation('plugin.name'),
        defaultMessage: 'Liquid Email Templates',
      },
      permissions: PERMISSIONS.read,
      Component: async () => {
        const { App } = await import('./pages/App');

        return App;
      },
    });

    app.registerPlugin({
      id: PLUGIN_ID,
      initializer: Initializer,
      isReady: false,
      name: PLUGIN_ID,
      injectionZones: INJECTION_ZONES,
      // Read by other plugins with `getPlugin('liquid-templates').apis`
      apis: { extensionsApiVersion: EXTENSIONS_API_VERSION, SideNavBar },
    });
  },

  async registerTrads(app: any) {
    const { locales } = app;

    const importedTranslations = await Promise.all(
      (locales as string[]).map((locale) => {
        return import(`./translations/${locale}.json`)
          .then(({ default: data }) => {
            return {
              data: prefixPluginTranslations(data, PLUGIN_ID),
              locale,
            };
          })
          .catch(() => {
            return {
              data: {},
              locale,
            };
          });
      })
    );

    return importedTranslations;
  },
};

export type {
  TEditTemplateActionProps,
  TInjectedComponent,
  TInjectionZone,
  TTemplateListActionProps,
} from './extensions';
export type { TTemplateFormValues, TTemplateType } from './components/TemplateForm';
