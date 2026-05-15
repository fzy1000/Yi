// 轻量级用户态。订阅模式让多个页面共享同一份登录状态，避免每页都自己请求 getProfile。
//
// 注意：state.userId 是"平台无关用户 ID"，并不等于微信 openid（虽然当前默认实现下值相同）。
// 业务代码统一引用 userId，不要再引用 openid。

const { storage } = require("../platform");

const STORAGE_KEY = "barter:user";

const state = {
  userId: "",
  user: null
};
const listeners = new Set();

function emit() {
  for (const fn of listeners) {
    try { fn(state); } catch (e) { console.error("[userStore] listener", e); }
  }
}

function subscribe(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

function getState() {
  return state;
}

function isLoggedIn() {
  return !!state.userId;
}

function setUser(userId, user) {
  state.userId = userId || "";
  state.user = user || null;
  storage.set(STORAGE_KEY, { userId: state.userId, user: state.user });
  emit();
}

function patchUser(partial) {
  if (!state.user) return;
  state.user = { ...state.user, ...partial };
  storage.set(STORAGE_KEY, { userId: state.userId, user: state.user });
  emit();
}

function clear() {
  state.userId = "";
  state.user = null;
  storage.remove(STORAGE_KEY);
  emit();
}

function hydrate() {
  const cached = storage.get(STORAGE_KEY);
  if (cached && typeof cached === "object" && cached.userId) {
    state.userId = cached.userId;
    state.user = cached.user || null;
    emit();
  }
}

module.exports = {
  hydrate,
  subscribe,
  getState,
  isLoggedIn,
  setUser,
  patchUser,
  clear
};
