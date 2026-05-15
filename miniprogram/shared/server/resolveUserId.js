// 云函数侧"取当前 userId"的统一入口。
//
// 现状（微信小程序版）：唯一身份来源是 wxContext.OPENID，对应 identities 表里
// (provider=wechat, providerUid=openid) 这条记录。
//
// 未来扩展（独立后端 / RN）：把 token 解析逻辑接到这里，输出仍然是 userId 字符串。
// 业务云函数永远只关心 userId，不再直接读 wxContext.OPENID。

const { PROVIDER, COLLECTION } = require("../constants");

/**
 * @param {{ wxContext, db }} ctx
 * @returns {Promise<string|null>} 返回 userId；未登录或未注册返回 null
 */
async function resolveUserId({ wxContext, db }) {
  if (!wxContext || !wxContext.OPENID) return null;

  // 优化：本仓库 wechat 分支下 userId 直接等于 openid（见 shared/domain/identity.js），
  // 因此可以先尝试直接当作 userId 用，再回退查表。
  const openid = wxContext.OPENID;

  // 直接当 userId（成立的前提：本仓库 deriveUserId 对 wechat 的策略 = openid）
  if (db) {
    const probe = await db.collection(COLLECTION.USERS).doc(openid).get().catch(() => null);
    if (probe && probe.data) return openid;
    // 落地查表：兼容未来 userId != openid 的情况
    const idRes = await db
      .collection(COLLECTION.IDENTITIES)
      .where({ provider: PROVIDER.WECHAT, providerUid: openid })
      .limit(1)
      .get()
      .catch(() => null);
    if (idRes && idRes.data && idRes.data.length > 0) {
      return idRes.data[0].userId;
    }
  }
  return null;
}

module.exports = { resolveUserId };
