const LIMIT_KEYS = ['parseLimit', 'renderLimit', 'memoryLimit'];

export default {
  default: {
    /** Overrides the LiquidJS limits used for every render (see RENDER_LIMITS) */
    renderLimits: {},
  },
  validator(config: { renderLimits?: Record<string, unknown> }) {
    const limits = config?.renderLimits ?? {};

    if (typeof limits !== 'object' || Array.isArray(limits)) {
      throw new Error('[liquid-templates] renderLimits must be an object');
    }

    for (const [key, value] of Object.entries(limits)) {
      if (!LIMIT_KEYS.includes(key)) {
        throw new Error(
          `[liquid-templates] Unknown renderLimits key "${key}"; use ${LIMIT_KEYS.join(', ')}`
        );
      }
      if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
        throw new Error(`[liquid-templates] renderLimits.${key} must be a positive integer`);
      }
    }
  },
};
