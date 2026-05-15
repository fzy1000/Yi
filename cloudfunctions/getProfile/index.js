const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, notFound } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) return unauthorized();

  const db = cloud.database();
  const _ = db.command;
  const users = db.collection("users");
  const items = db.collection("items");
  const limit = clamp(Number(event.limit) || 5, 1, 10);

  const userRes = await users.doc(openid).get().catch(() => null);
  if (!userRes || !userRes.data) return notFound("用户不存在，请先登录");

  const user = userRes.data;
  const creditScore = shared.clampCreditScore(user.creditScore);
  const creditLevel = shared.getCreditLevel(creditScore);
  const profile = { ...user, creditScore, creditLevel };

  if (profile.creditLevel !== user.creditLevel) {
    await users.doc(openid).update({
      data: { creditLevel, updatedAt: Date.now() }
    });
  }

  const itemsRes = await items
    .where({
      ownerOpenId: openid,
      status: _.neq(shared.STATUS.ITEM.DELETED)
    })
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  return ok({ profile, recentItems: itemsRes.data || [] });
};

function clamp(n, min, max) {
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}
