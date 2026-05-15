const test = require("node:test");
const assert = require("node:assert/strict");
const { isPriceMatchable, getPriceWindow, getPriceDiffPercent } = require("../shared/domain/price");

test("isPriceMatchable: 经典区间", () => {
  assert.equal(isPriceMatchable(100, 90), true);  // -10%
  assert.equal(isPriceMatchable(100, 110), true); // +10%
  assert.equal(isPriceMatchable(100, 89.99), false);
  assert.equal(isPriceMatchable(100, 110.01), false);
  assert.equal(isPriceMatchable(100, 100), true);
});

test("isPriceMatchable: 浮点精度边界", () => {
  // 33.33 * 1.1 = 36.663；候选恰好这个值应被允许
  assert.equal(isPriceMatchable(33.33, 33.33 * 1.1), true);
  assert.equal(isPriceMatchable(33.33, 33.33 * 0.9), true);
});

test("isPriceMatchable: 非法输入", () => {
  assert.equal(isPriceMatchable(0, 0), false);
  assert.equal(isPriceMatchable(-1, 1), false);
  assert.equal(isPriceMatchable("abc", 10), false);
  assert.equal(isPriceMatchable(10, undefined), false);
});

test("getPriceWindow: 区间边界与 isPriceMatchable 一致", () => {
  const w = getPriceWindow(100);
  // 浮点乘法可能产生 110.00000000000001 之类的尾差，业务上无影响。
  assert.ok(Math.abs(w.min - 90) < 1e-9);
  assert.ok(Math.abs(w.max - 110) < 1e-9);
});

test("getPriceWindow: 非法 base 返回 null", () => {
  assert.equal(getPriceWindow(0), null);
  assert.equal(getPriceWindow("x"), null);
});

test("getPriceDiffPercent", () => {
  assert.equal(getPriceDiffPercent(100, 105), 5);
  assert.equal(getPriceDiffPercent(100, 95), 5);
  assert.equal(getPriceDiffPercent(0, 5), null);
});
