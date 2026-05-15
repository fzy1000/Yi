const { call } = require("../../services/api");

Page({
  data: {
    loading: false,
    agreed: true
  },
  onChangeAgree(e) {
    this.setData({ agreed: e.detail.value.length > 0 });
  },
  async onLoginTap() {
    if (this.data.loading) {
      return;
    }
    if (!this.data.agreed) {
      wx.showToast({ title: "请先勾选协议", icon: "none" });
      return;
    }
    this.setData({ loading: true });
    let userInfo = null;
    try {
      // 尝试读取昵称/头像；新基础库或用户拒绝时降级为默认昵称，不阻塞登录
      try {
        const profile = await wx.getUserProfile({
          desc: "用于创建你的以物换物账号"
        });
        userInfo = profile && profile.userInfo ? profile.userInfo : null;
      } catch (err) {
        console.warn("[login] getUserProfile fallback:", err && err.errMsg);
      }
      const result = await call("login", { userInfo: userInfo || {} });
      const app = getApp();
      app.globalData.openid = result.openid;
      app.globalData.userInfo = result.user;
      try {
        wx.setStorageSync("openid", result.openid);
      } catch (_) {}
      wx.showToast({ title: "登录成功", icon: "success" });
      setTimeout(() => {
        wx.switchTab({
          url: "/pages/items/index",
          fail: () => {
            wx.reLaunch({ url: "/pages/items/index" });
          }
        });
      }, 300);
    } catch (error) {
      const msg = (error && error.message) || "登录失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  }
});
