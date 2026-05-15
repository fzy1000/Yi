const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation, notFound, forbidden } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const { ITEM, SWIPE_ACTION, MATCH } = shared.STATUS;

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) return unauthorized();

  const targetItemId = String(event.targetItemId || "").trim();
  if (!targetItemId) return validation("缺少 targetItemId");

  const db = cloud.database();
  const _ = db.command;
  const items = db.collection("items");
  const swipes = db.collection("swipes");
  const users = db.collection("users");
  const matches = db.collection("matches");

  const targetRes = await items.doc(targetItemId).get().catch(() => null);
  if (!targetRes || !targetRes.data) return notFound("目标物品不存在");
  if (targetRes.data.ownerOpenId !== openid) return forbidden("无权限查看该物品喜欢记录");

  const swipeRes = await swipes
    .where({ toItemId: targetItemId, action: SWIPE_ACTION.LIKE })
    .orderBy("createdAt", "desc")
    .limit(shared.MATCH.INCOMING_LIMIT)
    .get();

  const rawList = swipeRes.data || [];
  if (rawList.length === 0) return ok({ list: [] });

  const fromItemIds = unique(rawList.map((r) => r.fromItemId));
  const fromItemsRes = await items
    .where({ _id: _.in(fromItemIds), status: _.neq(ITEM.DELETED) })
    .get();
  const itemMap = indexBy(fromItemsRes.data || [], "_id");

  const ownerIds = unique((fromItemsRes.data || []).map((it) => it.ownerOpenId));
  let userMap = {};
  if (ownerIds.length > 0) {
    const userRes = await users.where({ _id: _.in(ownerIds) }).get();
    userMap = indexBy(userRes.data || [], "_id");
  }

  const pairKeys = unique(rawList.map((r) => shared.getPairKey(r.fromItemId, targetItemId)));
  let matchMap = {};
  if (pairKeys.length > 0) {
    const matchRes = await matches.where({ pairKey: _.in(pairKeys) }).get();
    matchMap = indexBy(matchRes.data || [], "pairKey");
  }

  const list = rawList
    .map((r) => {
      const fromItem = itemMap[r.fromItemId];
      if (!fromItem || fromItem.ownerOpenId === openid) return null;
      const pk = shared.getPairKey(r.fromItemId, targetItemId);
      const fromUser = userMap[fromItem.ownerOpenId] || {
        nickName: "微信用户",
        avatarUrl: "",
        creditScore: shared.PROFILE.CREDIT_INIT,
        creditLevel: "A"
      };
      return {
        fromItemId: r.fromItemId,
        toItemId: targetItemId,
        createdAt: r.createdAt,
        fromItem,
        fromUser,
        matched: Boolean(matchMap[pk] && matchMap[pk].status === MATCH.MATCHED)
      };
    })
    .filter(Boolean);

  return ok({ list });
};

function unique(arr) {
  return [...new Set(arr)];
}
function indexBy(arr, key) {
  return arr.reduce((acc, x) => {
    acc[x[key]] = x;
    return acc;
  }, {});
}
