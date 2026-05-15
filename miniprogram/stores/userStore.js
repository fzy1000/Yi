// 轻量级用户态。订阅模式让多个页面共享同一份登录状态，避免每页都自己请求 getProfile。
// 也避免了 app.globalData.openid 散落在各处导致的"假登录"。

const { storage } = require("../platform");

const STORAGE_KEY = "barter:user";

const state = {
  openid: "",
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
  return !!state.openid;
}

function setUser(openid, user) {
  state.openid = openid || "";
  state.user = user || null;
  storage.set(STORAGE_KEY, { openid: state.openid, user: state.user });
  emit();
}

function patchUser(partial) {
  if (!state.user) return;
  state.user = { ...state.user, ...partial };
  storage.set(STORAGE_KEY, { openid: state.openid, user: state.user });
  emit();
}

function clear() {
  state.openid = "";
  state.user = null;
  storage.remove(STORAGE_KEY);
  emit();
}

function hydrate() {
  const cached = storage.get(STORAGE_KEY);
  if (cached && typeof cached === "object" && cached.openid) {
    state.openid = cached.openid;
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
