const { MATCH } = require("../constants");

// 判断两个价格是否落在「价差 <= MATCH.PRICE_DIFF_RATIO_MAX」（默认 10%）的可匹配区间内。
// 与 getPriceWindow 共享同一边界口径，避免前端筛选与后端校验不一致。
function isPriceMatchable(basePrice, candidatePrice, ratio = MATCH.PRICE_DIFF_RATIO_MAX) {
  const base = Number(basePrice);
  const cand = Number(candidatePrice);
  if (!Number.isFinite(base) || base <= 0) return false;
  if (!Number.isFinite(cand) || cand <= 0) return false;
  return Math.abs(cand - base) / base <= ratio + Number.EPSILON;
}

function getPriceWindow(basePrice, ratio = MATCH.PRICE_DIFF_RATIO_MAX) {
  const base = Number(basePrice);
  if (!Number.isFinite(base) || base <= 0) {
    return null;
  }
  return {
    min: base * (1 - ratio),
    max: base * (1 + ratio)
  };
}

function getPriceDiffPercent(basePrice, candidatePrice) {
  const base = Number(basePrice);
  const cand = Number(candidatePrice);
  if (!Number.isFinite(base) || base <= 0) return null;
  if (!Number.isFinite(cand)) return null;
  return (Math.abs(cand - base) / base) * 100;
}

module.exports = {
  isPriceMatchable,
  getPriceWindow,
  getPriceDiffPercent
};
