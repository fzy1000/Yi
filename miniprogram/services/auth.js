// 登录领域服务。
//
// 调用方只需要 `await ensureLogin()`，无需关心：
//   - provider 是哪种登录方式
//   - 是否取得了微信头像 / 昵称
//   - userId 怎么算
//
// 现阶段微信小程序版只实现了 provider=wechat；其它 provider 已经在云函数与
// userStore 层预留好（见 shared/domain/identity.js），未来加手机号、邮箱、Apple ID
// 时只需要在这里加一个 loginWith<Provider>() 即可，不需要改 store / pages。

const api = require("./api");
const userStore = require("../stores/userStore");
const { auth } = require("../platform");
const shared = require("../shared");

async function loginWithWeChat() {
  // 新基础库可能拒绝 getUserProfile，允许 null（用默认昵称建档）
  const userInfo = await auth.getUserProfile().catch(() => null);
  const result = await api.login({
    provider: shared.PROVIDER.WECHAT,
    userInfo: userInfo || {}
  });
  userStore.setUser(result.userId, result.user);
  return result;
}

// 未来扩展点（占位实现，未对接真实后端）：
async function loginWithPhone({ phone, code } = {}) {
  throw new Error("loginWithPhone 暂未在云函数侧启用，请等待独立后端版本");
}

async function login() {
  return loginWithWeChat();
}

async function ensureLogin() {
  if (userStore.isLoggedIn()) return userStore.getState();
  await login();
  return userStore.getState();
}

function logout() {
  userStore.clear();
}

module.exports = {
  login,
  loginWithWeChat,
  loginWithPhone,
  ensureLogin,
  logout
};
