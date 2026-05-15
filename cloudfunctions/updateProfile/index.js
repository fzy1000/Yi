const cloud = require("wx-server-sdk");
const shared = require("./shared");
const { ok, unauthorized, validation, notFound } = shared.respond;

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) return unauthorized();

  const v = shared.validateUpdateProfile(event);
  if (!v.ok) return validation(v.message);

  const db = cloud.database();
  const users = db.collection("users");
  const userRes = await users.doc(openid).get().catch(() => null);
  if (!userRes || !userRes.data) return notFound("用户不存在，请先登录");

  await users.doc(openid).update({
    data: { bio: v.normalized.bio, updatedAt: Date.now() }
  });

  return ok();
};
