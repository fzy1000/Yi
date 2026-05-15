const test = require("node:test");
const assert = require("node:assert/strict");
const {
  deriveUserId,
  generateUserId,
  normalizeProviderUid,
  buildIdentity,
  assertProvider
} = require("../shared/domain/identity");
const { PROVIDER } = require("../shared/constants");

test("deriveUserId: 微信用户的 userId 直接等于 openid", () => {
  assert.equal(deriveUserId(PROVIDER.WECHAT, "oA1B2C3"), "oA1B2C3");
  assert.equal(deriveUserId(PROVIDER.WECHAT, "  oA1B2C3  "), "oA1B2C3");
});

test("deriveUserId: 非微信 provider 生成 UUID", () => {
  const a = deriveUserId(PROVIDER.PHONE, "+8613800138000");
  const b = deriveUserId(PROVIDER.PHONE, "+8613800138000");
  assert.notEqual(a, b); // 每次都新生成
  assert.match(a, /^[0-9a-f]{32}$/);
});

test("deriveUserId: 不支持的 provider 抛错", () => {
  assert.throws(() => deriveUserId("twitter", "x"));
});

test("generateUserId: 始终是 32 位十六进制", () => {
  for (let i = 0; i < 50; i += 1) {
    const id = generateUserId();
    assert.match(id, /^[0-9a-f]{32}$/);
  }
});

test("normalizeProviderUid: trim 且必填", () => {
  assert.equal(normalizeProviderUid(PROVIDER.WECHAT, "  x "), "x");
  assert.throws(() => normalizeProviderUid(PROVIDER.WECHAT, ""));
  assert.throws(() => normalizeProviderUid(PROVIDER.WECHAT, "   "));
  assert.throws(() => normalizeProviderUid(PROVIDER.WECHAT, null));
});

test("buildIdentity: 默认 provider=wechat 且 metadata 兜底", () => {
  const i = buildIdentity({ providerUid: "openidX" });
  assert.equal(i.provider, PROVIDER.WECHAT);
  assert.equal(i.providerUid, "openidX");
  assert.deepEqual(i.metadata, {});
});

test("buildIdentity: 透传非法 metadata 时给空对象", () => {
  assert.deepEqual(buildIdentity({ provider: PROVIDER.PHONE, providerUid: "u1", metadata: "junk" }).metadata, {});
  assert.deepEqual(buildIdentity({ provider: PROVIDER.PHONE, providerUid: "u1", metadata: null }).metadata, {});
});

test("assertProvider: 覆盖全部枚举", () => {
  for (const p of Object.values(PROVIDER)) assertProvider(p);
  assert.throws(() => assertProvider("unknown"));
});
