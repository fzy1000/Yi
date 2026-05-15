const { ui, nav } = require("../../../platform");
const api = require("../../../services/api");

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
    const targetItemId = (query && query.targetItemId) || "";
    if (!targetItemId) {
      ui.toast("缺少目标物品");
      setTimeout(() => nav.back(), 500);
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
      const result = await api.listIncomingLikes({ targetItemId: this.data.targetItemId });
      this.setData({ list: result.list || [], loaded: true });
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ loading: false });
    }
  },

  async onLikeBack(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId || this.data.processingId) return;
    this.setData({ processingId: fromItemId });
    try {
      const res = await api.respondIncomingLike({
        targetItemId: this.data.targetItemId,
        fromItemId,
        action: "like"
      });
      if (res.matched) {
        await ui.confirm({
          title: "匹配成功",
          content: "双方都喜欢对方的物品，去联系完成交换吧！",
          showCancel: false
        });
      } else {
        ui.success("已回赞");
      }
      this.loadList();
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ processingId: "" });
    }
  },

  async onDismiss(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId || this.data.processingId) return;
    this.setData({ processingId: fromItemId });
    try {
      await api.respondIncomingLike({
        targetItemId: this.data.targetItemId,
        fromItemId,
        action: "dislike"
      });
      ui.toast("已忽略");
      this.loadList();
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ processingId: "" });
    }
  },

  onPreviewItem(e) {
    const fromItemId = e.currentTarget.dataset.fromid;
    if (!fromItemId) return;
    nav.navigateTo(`/pages/items/detail/index?id=${fromItemId}`);
  }
});
