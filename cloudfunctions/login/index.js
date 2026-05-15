const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, internal } = shared.respond;
const { COLLECTION, PROVIDER } = shared;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

/**
 * login（身份桥接版）
 *
 * 入参：
 *   { provider?: "wechat" | ...   // 默认 "wechat"
 *     providerUid?: string         // 默认从 wxContext.OPENID 取
 *     userInfo?: { nickName, avatarUrl }
 *     metadata?: object }          // 由各 provider 自定义
 *
 * 内部流程：
 *   1. 解析 (provider, providerUid)；wechat 强制以 wxContext.OPENID 为准
 *   2. 在 identities 表查 (provider, providerUid)
 *   3. 命中 -> 走"老用户"分支，更新昵称头像
 *   4. 未命中 -> 新建 users 文档 + identities 文档
 *
 * 返回：
 *   { userId, user }
 *
 * 安全说明：
 *   - wechat 分支的 providerUid 只信任 wxContext.OPENID，不信任前端传入；
 *   - 其它 provider 当前在云函数侧没有验证手段，须搭配后端 token 校验，
 *     未来移植到独立后端时再启用，这里只是把模型预留出来。
 */
exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const provider = String(event.provider || PROVIDER.WECHAT);

  let providerUid;
  if (provider === PROVIDER.WECHAT) {
    if (!wxContext.OPENID) {
      return unauthorized("未获取到微信登录身份");
    }
    providerUid = wxContext.OPENID;
  } else {
    // 非微信 provider 当前云函数不签发，必须经由后端中间层。
    return unauthorized(`provider=${provider} 暂未在云函数侧启用`);
  }

  try {
    const identity = shared.buildIdentity({ provider, providerUid, metadata: event.metadata });
    const result = await upsertIdentityAndUser(identity, event.userInfo || {});
    return ok({ userId: result.userId, user: result.user });
  } catch (e) {
    console.error("[login] failed:", e);
    return internal(e.message || "登录失败");
  }
};

async function upsertIdentityAndUser(identity, userInfo) {
  const db = cloud.database();
  const identities = db.collection(COLLECTION.IDENTITIES);
  const users = db.collection(COLLECTION.USERS);
  const now = Date.now();

  // 1. 先看 identities 表里有没有
  const idRes = await identities
    .where({ provider: identity.provider, providerUid: identity.providerUid })
    .limit(1)
    .get();

  if (idRes.data && idRes.data.length > 0) {
    // 老身份：直接复用 userId
    const userId = idRes.data[0].userId;
    const userRes = await users.doc(userId).get().catch(() => null);
    if (!userRes || !userRes.data) {
      // 数据不一致：identities 有，users 没了。重建 user 文档。
      const user = buildUserDoc({ userId, userInfo, now });
      await users.doc(userId).set({ data: user });
      return { userId, user };
    }
    const data = userRes.data;
    const patch = {
      nickName: userInfo.nickName || data.nickName,
      avatarUrl: userInfo.avatarUrl || data.avatarUrl,
      creditLevel: shared.getCreditLevel(shared.clampCreditScore(data.creditScore)),
      updatedAt: now
    };
    await users.doc(userId).update({ data: patch });
    return { userId, user: { ...data, ...patch } };
  }

  // 2. 新身份：派生 userId（微信下等于 openid，其它生成 UUID），建账户
  const userId = shared.deriveUserId(identity.provider, identity.providerUid);
  const user = buildUserDoc({ userId, userInfo, now });

  // 先建 user 再建 identity，避免 identities 出现孤儿
  await users.doc(userId).set({ data: user });
  await identities.add({
    data: {
      userId,
      provider: identity.provider,
      providerUid: identity.providerUid,
      metadata: identity.metadata,
      createdAt: now
    }
  });

  return { userId, user };
}

function buildUserDoc({ userId, userInfo, now }) {
  return {
    _id: userId,
    nickName: userInfo.nickName || "微信用户",
    avatarUrl: userInfo.avatarUrl || "",
    bio: "",
    creditScore: shared.PROFILE.CREDIT_INIT,
    creditLevel: shared.getCreditLevel(shared.PROFILE.CREDIT_INIT),
    matchedCount: 0,
    complaintCount: 0,
    createdAt: now,
    updatedAt: now
  };
}
