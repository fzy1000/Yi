const { PROFILE } = require("../constants");

// 信用分 -> 信用等级（A/B/C/D）
// PRD §3.4：A 90-100；B 75-89；C 60-74；D 0-59
function getCreditLevel(score) {
  const s = clampCreditScore(score);
  if (s >= 90) return "A";
  if (s >= 75) return "B";
  if (s >= 60) return "C";
  return "D";
}

function clampCreditScore(score) {
  // null/undefined 视为"未提供"，回落到初始分（而不是被 Number 转成 0）
  if (score === null || score === undefined) return PROFILE.CREDIT_INIT;
  const n = Number(score);
  if (!Number.isFinite(n)) return PROFILE.CREDIT_INIT;
  if (n < PROFILE.CREDIT_MIN) return PROFILE.CREDIT_MIN;
  if (n > PROFILE.CREDIT_MAX) return PROFILE.CREDIT_MAX;
  return n;
}

module.exports = {
  getCreditLevel,
  clampCreditScore
};
