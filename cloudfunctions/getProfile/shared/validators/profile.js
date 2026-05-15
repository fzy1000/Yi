const { PROFILE } = require("../constants");

function validateUpdateProfile(payload) {
  const raw = payload || {};
  const bio = String(raw.bio == null ? "" : raw.bio).trim();
  if (bio.length > PROFILE.BIO_MAX) {
    return { ok: false, message: `简介不能超过 ${PROFILE.BIO_MAX} 字` };
  }
  return { ok: true, normalized: { bio } };
}

module.exports = { validateUpdateProfile };
