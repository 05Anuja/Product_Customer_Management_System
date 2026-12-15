/**
 * Escapes special regular-expression characters in user-supplied search strings.
 */
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  escapeRegex,
};
