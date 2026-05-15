const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) {
    return unauthorized("未获取到登录身份");
  }
  const db = cloud.database();
  const users = db.collection("users");
  const now = Date.now();
  const userInfo = event.userInfo || {};

  const current = await users.doc(openid).get().catch(() => null);
  if (!current || !current.data) {
    const doc = {
      _id: openid,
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
    await users.doc(openid).set({ data: doc });
    return ok({ openid, user: doc });
  }

  const data = current.data;
  const nickName = userInfo.nickName || data.nickName;
  const avatarUrl = userInfo.avatarUrl || data.avatarUrl;
  const creditLevel = shared.getCreditLevel(shared.clampCreditScore(data.creditScore));

  await users.doc(openid).update({
    data: { nickName, avatarUrl, creditLevel, updatedAt: now }
  });

  return ok({
    openid,
    user: { ...data, nickName, avatarUrl, creditLevel }
  });
};
