/**
 * Parse boolean values from various representations:
 * true, false, "true", "false", 1, 0, "1", "0"
 * Default remains false unless explicitly provided.
 */
export const parseBoolean = (val, defaultValue = false) => {
  if (val === undefined || val === null || val === "") return defaultValue;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const cleaned = val.trim().toLowerCase();
    if (cleaned === 'true' || cleaned === '1') return true;
    if (cleaned === 'false' || cleaned === '0') return false;
  }
  return defaultValue;
};

export default parseBoolean;
