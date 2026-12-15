export const PLUGIN_ID = 'liquid-templates';

export const LIQUID_TEMPLATE_UID = 'plugin::liquid-templates.liquid-template';
export const LIQUID_BASE_TEMPLATE_UID = 'plugin::liquid-templates.liquid-base-template';

export const REFERENCE_ID_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Admin permission actions, registered as `plugin::liquid-templates.<uid>` */
export const ACTIONS = {
  read: `plugin::${PLUGIN_ID}.read`,
  create: `plugin::${PLUGIN_ID}.create`,
  update: `plugin::${PLUGIN_ID}.update`,
  delete: `plugin::${PLUGIN_ID}.delete`,
  send: `plugin::${PLUGIN_ID}.send`,
} as const;

/**
 * LiquidJS limits for every render. They can be changed with the plugin config
 * `renderLimits` (same keys).
 */
export const RENDER_LIMITS = {
  /** Characters of template source per parse */
  parseLimit: 1_000_000,
  /** Milliseconds of render time */
  renderLimit: 5_000,
  /** Memory, as LiquidJS counts it */
  memoryLimit: 100_000_000,
};
