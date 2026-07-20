/**
 * Server-side input text sanitizer & validator
 * Strips control characters (except \\n, \\r, \\t), trims whitespace, and validates maximum length.
 */
export const validateText = (input, maxLength = 1000, fieldName = "Field", required = false) => {
  if (input === undefined || input === null) {
    if (required) {
      throw new Error(`${fieldName} is required.`);
    }
    return null;
  }

  if (typeof input !== "string") {
    input = String(input);
  }

  // Strip control characters except \\n, \\r, \\t
  // \\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F
  const sanitized = input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim();

  if (required && sanitized.length === 0) {
    throw new Error(`${fieldName} cannot be empty.`);
  }

  if (sanitized.length > maxLength) {
    throw new Error(`${fieldName} exceeds maximum allowed length of ${maxLength} characters.`);
  }

  return sanitized;
};

export default validateText;
