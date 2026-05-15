const test = require("node:test");
const assert = require("node:assert/strict");
const { getPairKey } = require("../shared/domain/pairKey");

test("pairKey: (a,b) 与 (b,a) 等价", () => {
  assert.equal(getPairKey("a1", "b2"), getPairKey("b2", "a1"));
});

test("pairKey: 按字典序拼接", () => {
  assert.equal(getPairKey("b", "a"), "a#b");
  assert.equal(getPairKey("10", "2"), "10#2"); // 字符串字典序
});

test("pairKey: 数字 id 也会被转字符串", () => {
  assert.equal(getPairKey(1, 2), "1#2");
});

test("pairKey: 空/无效 id 抛错", () => {
  assert.throws(() => getPairKey("", "x"));
  assert.throws(() => getPairKey(null, "x"));
  assert.throws(() => getPairKey("   ", "x"));
});
