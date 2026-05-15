const { MATCH } = require("../constants");

// 把两个物品 ID 排序后拼接成唯一对键。
// 用作 matches 集合的唯一索引值，保证 (A,B) 与 (B,A) 不会写出两条匹配。
function getPairKey(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) {
    throw new Error("pairKey: both ids must be non-empty");
  }
  return [x, y].sort().join(MATCH.PAIR_KEY_SEP);
}

function normalize(id) {
  if (id === null || id === undefined) return "";
  return String(id).trim();
}

module.exports = { getPairKey };
