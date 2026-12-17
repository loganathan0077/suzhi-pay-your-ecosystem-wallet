/**
 * Returns equivalent stored phone formats for lookup without blindly stripping
 * non-Indian country codes.
 */
function getEquivalentPhoneFormats(rawPhone) {
  const trimmed = String(rawPhone || "").trim();
  if (!trimmed) return [];

  const inE164 = trimmed.match(/^\+91(\d{10})$/);
  if (inE164) {
    return [trimmed, inE164[1]];
  }

  if (/^\d{10}$/.test(trimmed)) {
    return [trimmed, `+91${trimmed}`];
  }

  return [trimmed];
}

module.exports = { getEquivalentPhoneFormats };
