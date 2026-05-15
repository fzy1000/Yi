// 导航抽象。每个动作都返回 Promise<boolean>，方便 await。
// 将来移植到 RN 时换成 react-navigation 的 navigate / replace / reset。

function navigateTo(url) {
  return new Promise((resolve) => {
    wx.navigateTo({ url, success: () => resolve(true), fail: () => resolve(false) });
  });
}

function redirectTo(url) {
  return new Promise((resolve) => {
    wx.redirectTo({ url, success: () => resolve(true), fail: () => resolve(false) });
  });
}

function switchTab(url) {
  return new Promise((resolve) => {
    wx.switchTab({ url, success: () => resolve(true), fail: () => resolve(false) });
  });
}

function reLaunch(url) {
  return new Promise((resolve) => {
    wx.reLaunch({ url, success: () => resolve(true), fail: () => resolve(false) });
  });
}

// 优先 switchTab，失败时降级 reLaunch（解决 tab 路径配置变化时的崩溃）
async function goToTab(url) {
  if (await switchTab(url)) return true;
  return reLaunch(url);
}

function back(delta = 1) {
  return new Promise((resolve) => {
    wx.navigateBack({ delta, success: () => resolve(true), fail: () => resolve(false) });
  });
}

module.exports = { navigateTo, redirectTo, switchTab, reLaunch, goToTab, back };
