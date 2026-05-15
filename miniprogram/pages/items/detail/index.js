const { ui, nav, media } = require("../../../platform");
const api = require("../../../services/api");
const userStore = require("../../../stores/userStore");

Page({
  data: {
    itemId: "",
    item: null,
    loading: true,
    isOwner: false
  },
  onLoad(query) {
    const id = (query && query.id) || "";
    if (!id) {
      ui.toast("缺少参数");
      setTimeout(() => nav.back(), 500);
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
      const result = await api.getItemDetail({ itemId: this.data.itemId });
      const userId = userStore.getState().userId;
      this.setData({
        item: result.item,
        isOwner: !!(userId && result.item && result.item.ownerUserId === userId)
      });
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ loading: false });
    }
  },
  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    const urls = (this.data.item && this.data.item.images) || [];
    if (!url || urls.length === 0) return;
    media.previewImage(url, urls);
  },
  onSwipeTap() {
    if (!this.data.isOwner) return;
    nav.navigateTo(`/pages/match/swipe/index?baseItemId=${this.data.itemId}`);
  },
  onIncomingTap() {
    if (!this.data.isOwner) return;
    nav.navigateTo(`/pages/match/incoming/index?targetItemId=${this.data.itemId}`);
  }
});
