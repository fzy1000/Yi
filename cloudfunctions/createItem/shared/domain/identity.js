const { PROVIDER } = require("../constants");

// 身份模块：把"登录方式（provider）+ 该方式下的唯一 id（providerUid）"
// 转换为平台无关的 userId。account 表 / business 表只认 userId，与具体登录方式解耦。
//
// 设计选择（重要）：
//   - 首次微信登录的用户，userId 直接等于其 openid，保持向后兼容；
//   - 其它来源（手机号 / 邮箱 / Apple ID 等）调 generateUserId() 拿一个 32 位 UUID v4；
//   - 这样旧仓库就算已经积累了一些以 openid 为主键的数据，迁移成本最小（只重命名字段）。

const SUPPORTED = new Set(Object.values(PROVIDER));

function assertProvider(provider) {
  if (!SUPPORTED.has(provider)) {
    throw new Error(`identity: 不支持的 provider: ${provider}`);
  }
}

function normalizeProviderUid(provider, providerUid) {
  assertProvider(provider);
  const v = String(providerUid == null ? "" : providerUid).trim();
  if (!v) {
    throw new Error(`identity: providerUid 不能为空 (provider=${provider})`);
  }
  return v;
}

// 微信用户：用 openid 直接做 userId，零成本兼容历史数据。
// 其它 provider：随机生成 UUID。
function deriveUserId(provider, providerUid) {
  assertProvider(provider);
  if (provider === PROVIDER.WECHAT) {
    return normalizeProviderUid(provider, providerUid);
  }
  return generateUserId();
}

// 生成一个不依赖具体环境的 UUID v4。
// 在 Node 18+（云函数环境）有 globalThis.crypto.randomUUID；
// 在小程序基础库里也基本支持。这里做了 fallback，保持纯 JS。
function generateUserId() {
  const g = typeof globalThis !== "undefined" ? globalThis : {};
  const c = g.crypto;
  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID().replace(/-/g, "");
  }
  // RFC4122 v4 兜底实现
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// 给一次"身份载荷"做规范化，供 login 云函数直接落库。
function buildIdentity({ provider, providerUid, metadata }) {
  const p = provider || PROVIDER.WECHAT;
  return {
    provider: p,
    providerUid: normalizeProviderUid(p, providerUid),
    metadata: metadata && typeof metadata === "object" ? metadata : {}
  };
}

module.exports = {
  deriveUserId,
  generateUserId,
  normalizeProviderUid,
  buildIdentity,
  assertProvider
};
