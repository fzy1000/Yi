const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation, notFound } = shared.respond;
const { COLLECTION } = shared;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  const userId = await shared.resolveUserId({ wxContext, db });
  if (!userId) return unauthorized();

  const v = shared.validateUpdateProfile(event);
  if (!v.ok) return validation(v.message);

  const users = db.collection(COLLECTION.USERS);
  const userRes = await users.doc(userId).get().catch(() => null);
  if (!userRes || !userRes.data) return notFound("用户不存在，请先登录");

  await users.doc(userId).update({
    data: { bio: v.normalized.bio, updatedAt: Date.now() }
  });

  return ok();
};
