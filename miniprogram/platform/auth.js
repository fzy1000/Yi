// 取微信用户头像/昵称的兼容封装。新基础库已禁用 getUserProfile，
// 这里允许失败时直接返回 null，调用方应当能在没有 userInfo 的情况下继续登录。

function getUserProfile(desc = "用于创建你的账号") {
  return new Promise((resolve) => {
    if (typeof wx === "undefined" || typeof wx.getUserProfile !== "function") {
      resolve(null);
      return;
    }
    wx.getUserProfile({
      desc,
      success: (res) => resolve((res && res.userInfo) || null),
      fail: () => resolve(null)
    });
  });
}

module.exports = { getUserProfile };
