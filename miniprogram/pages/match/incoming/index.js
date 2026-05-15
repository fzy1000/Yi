const { call } = require("../../../services/api");

const DEFAULT_AVATAR = "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0";

Page({
  data: {
    targetItemId: "",
    list: [],
    loading: true,
    loaded: false,
    processingId: "",
    defaultAvatar: DEFAULT_AVATAR
  },

  onLoad(query) {
    const targetItemId = query && query.targetItemId;
    if (!targetItemId) {
      wx.showToast({ title: "缺少目标物品", icon: "none" });
      setTimeout(() => wx.navigateBack(), 500);
      return;
    }
    this.setData({ targetItemId });
    this.loadList();
  },

  async onPullDownRefresh() {
    await this.loadList();
    wx.stopPullDownRefresh();
  },

  async loadList() {
    this.setData({ loading: true });
    try {
      const result = await call("listIncomingLikes", { targetItemId: this.data.targetItemId });
      this.setData({
        list: result.list || [],
        loaded: true
      });
    } catch (e) {
      const msg = (e && e.message) || "加载失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },

  async onLikeBack(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId || this.data.processingId) return;
    this.setData({ processingId: fromItemId });
    try {
      const res = await call("respondIncomingLike", {
        targetItemId: this.data.targetItemId,
        fromItemId,
        action: "like"
      });
      if (res.matched) {
        wx.showModal({
          title: "匹配成功",
          content: "双方都喜欢对方的物品，去联系完成交换吧！",
          showCancel: false
        });
      } else {
        wx.showToast({ title: "已回赞", icon: "success" });
      }
      this.loadList();
    } catch (err) {
      const msg = (err && err.message) || "操作失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ processingId: "" });
    }
  },

  async onDismiss(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId || this.data.processingId) return;
    this.setData({ processingId: fromItemId });
    try {
      await call("respondIncomingLike", {
        targetItemId: this.data.targetItemId,
        fromItemId,
        action: "dislike"
      });
      wx.showToast({ title: "已忽略", icon: "none" });
      this.loadList();
    } catch (err) {
      const msg = (err && err.message) || "操作失败";
      wx.showToast({ title: msg, icon: "none" });
    } finally {
      this.setData({ processingId: "" });
    }
  },

  onPreviewItem(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId) return;
    wx.navigateTo({ url: `/pages/items/detail/index?id=${fromItemId}` });
  }
});
