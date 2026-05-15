// 登录领域服务。
// 调用方只需要 await ensureLogin()，无需关心 wx.getUserProfile / 缓存 / 云函数细节。

const api = require("./api");
const userStore = require("../stores/userStore");
const { auth } = require("../platform");

async function login() {
  // 新基础库可能拒绝 getUserProfile，允许 null（用默认昵称建档）
  const userInfo = await auth.getUserProfile().catch(() => null);
  const result = await api.login({ userInfo: userInfo || {} });
  userStore.setUser(result.openid, result.user);
  return result;
}

async function ensureLogin() {
  if (userStore.isLoggedIn()) return userStore.getState();
  await login();
  return userStore.getState();
}

function logout() {
  userStore.clear();
}

module.exports = { login, ensureLogin, logout };
