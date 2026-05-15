const { call } = require("../../../services/api");

Page({
  data: {
    items: [],
    loading: false,
    loaded: false
  },
  onShow() {
    this.loadItems();
  },
  async onPullDownRefresh() {
    await this.loadItems();
    wx.stopPullDownRefresh();
  },
  async loadItems() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const result = await call("listMyItems", { limit: 50 });
      this.setData({
        items: result.items || [],
        loaded: true
      });
    } catch (error) {
      const msg = String((error && error.message) || "");
      if (msg.includes("未登录")) {
        wx.redirectTo({ url: "/pages/login/index" });
        return;
      }
      wx.showToast({ title: msg || "加载失败", icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },
  onCreateTap() {
    wx.navigateTo({ url: "/pages/items/create/index" });
  },
  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/items/detail/index?id=${id}` });
  }
});
