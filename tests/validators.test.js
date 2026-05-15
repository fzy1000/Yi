const test = require("node:test");
const assert = require("node:assert/strict");
const { validateCreateItem } = require("../shared/validators/item");
const { validateUpdateProfile } = require("../shared/validators/profile");
const { validateSwipeAction } = require("../shared/validators/swipe");

test("validateCreateItem: 合法输入返回 normalized", () => {
  const r = validateCreateItem({
    images: ["a", "b"],
    description: "  九成新耳机  ",
    tags: ["数码", "九成新", ""],
    price: 199.999
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.normalized.images, ["a", "b"]);
  assert.equal(r.normalized.description, "九成新耳机");
  assert.deepEqual(r.normalized.tags, ["数码", "九成新"]);
  assert.equal(r.normalized.price, 200); // round2
});

test("validateCreateItem: 图片数量边界", () => {
  assert.equal(validateCreateItem({ images: [], description: "x", price: 1 }).ok, false);
  const tooMany = Array(10).fill("u");
  assert.equal(validateCreateItem({ images: tooMany, description: "x", price: 1 }).ok, false);
});

test("validateCreateItem: 描述长度", () => {
  assert.equal(validateCreateItem({ images: ["a"], description: "", price: 1 }).ok, false);
  const long = "x".repeat(201);
  assert.equal(validateCreateItem({ images: ["a"], description: long, price: 1 }).ok, false);
});

test("validateCreateItem: 标签个数与长度", () => {
  const many = Array(11).fill("t");
  assert.equal(validateCreateItem({ images: ["a"], description: "ok", tags: many, price: 1 }).ok, false);

  assert.equal(
    validateCreateItem({ images: ["a"], description: "ok", tags: ["x".repeat(13)], price: 1 }).ok,
    false
  );
});

test("validateCreateItem: 价格必须 > 0", () => {
  assert.equal(validateCreateItem({ images: ["a"], description: "ok", price: 0 }).ok, false);
  assert.equal(validateCreateItem({ images: ["a"], description: "ok", price: -1 }).ok, false);
  assert.equal(validateCreateItem({ images: ["a"], description: "ok", price: "abc" }).ok, false);
});

test("validateUpdateProfile: 长度边界", () => {
  assert.equal(validateUpdateProfile({ bio: "" }).ok, true);
  assert.equal(validateUpdateProfile({ bio: "x".repeat(150) }).ok, true);
  assert.equal(validateUpdateProfile({ bio: "x".repeat(151) }).ok, false);
});

test("validateUpdateProfile: null/undefined 视为空", () => {
  assert.equal(validateUpdateProfile({}).ok, true);
  assert.equal(validateUpdateProfile({ bio: null }).ok, true);
});

test("validateSwipeAction", () => {
  assert.equal(validateSwipeAction("like").ok, true);
  assert.equal(validateSwipeAction("dislike").ok, true);
  assert.equal(validateSwipeAction("LIKE").ok, false);
  assert.equal(validateSwipeAction("foo").ok, false);
});
