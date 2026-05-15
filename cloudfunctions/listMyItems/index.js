const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  if (!wxContext.OPENID) {
    return unauthorized();
  }
  const db = cloud.database();
  const limit = clamp(Number(event.limit) || 20, 1, 50);
  const res = await db
    .collection("items")
    .where({
      ownerOpenId: wxContext.OPENID,
      status: db.command.neq(shared.STATUS.ITEM.DELETED)
    })
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return ok({ items: res.data || [] });
};

function clamp(n, min, max) {
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}
