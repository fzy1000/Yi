const test = require("node:test");
const assert = require("node:assert/strict");
const { getCreditLevel, clampCreditScore } = require("../shared/domain/credit");

test("getCreditLevel: 边界值", () => {
  assert.equal(getCreditLevel(100), "A");
  assert.equal(getCreditLevel(90), "A");
  assert.equal(getCreditLevel(89), "B");
  assert.equal(getCreditLevel(75), "B");
  assert.equal(getCreditLevel(74), "C");
  assert.equal(getCreditLevel(60), "C");
  assert.equal(getCreditLevel(59), "D");
  assert.equal(getCreditLevel(0), "D");
});

test("getCreditLevel: 非法输入回落到默认初始分", () => {
  // 默认初始分 100 -> A
  assert.equal(getCreditLevel(undefined), "A");
  assert.equal(getCreditLevel(null), "A");
  assert.equal(getCreditLevel("abc"), "A");
});

test("clampCreditScore: 范围裁剪", () => {
  assert.equal(clampCreditScore(-10), 0);
  assert.equal(clampCreditScore(150), 100);
  assert.equal(clampCreditScore(42), 42);
  assert.equal(clampCreditScore("80"), 80);
});
