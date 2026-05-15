const { call } = require("../../../services/api");

Page({
  data: {
    itemId: "",
    item: null,
    loading: true,
    isOwner: false
  },
  onLoad(query) {
    const id = query && query.id;
    if (!id) {
      wx.showToast({ title: "缺少参数", icon: "none" });
      setTimeout(() => wx.navigateBack(), 500);
      return;
    }
    this.setData({ itemId: id });
    this.loadDetail();
  },
  onShow() {
    if (this.data.itemId && !this.data.loading) {
      this.loadDetail();
    }
  },
  async loadDetail() {
    this.setData({ loading: true });
    try {
      const result = await call("getItemDetail", { itemId: this.data.itemId });
      const app = getApp();
      const openid = app.globalData && app.globalData.openid;
      this.setData({
        item: result.item,
        isOwner: !!(openid && result.item && result.item.ownerOpenId === openid)
      });
    } catch (e) {
      const msg = (e && e.message) || "加载失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },
  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = (this.data.item && this.data.item.images) || [];
    if (!url || urls.length === 0) return;
    wx.previewImage({ current: url, urls });
  },
  onSwipeTap() {
    if (!this.data.isOwner) return;
    wx.navigateTo({ url: `/pages/match/swipe/index?baseItemId=${this.data.itemId}` });
  },
  onIncomingTap() {
    if (!this.data.isOwner) return;
    wx.navigateTo({ url: `/pages/match/incoming/index?targetItemId=${this.data.itemId}` });
  }
});
