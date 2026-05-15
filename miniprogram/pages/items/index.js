const { ui, nav } = require("../../platform");
const api = require("../../services/api");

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
      const result = await api.listMyItems({ limit: 50 });
      this.setData({ items: result.items || [], loaded: true });
    } catch (err) {
      if (err && err.code === "UNAUTHORIZED") {
        nav.redirectTo("/pages/login/index");
        return;
      }
      ui.error(err);
    } finally {
      this.setData({ loading: false });
    }
  },
  onCreateTap() {
    nav.navigateTo("/pages/items/create/index");
  },
  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    nav.navigateTo(`/pages/items/detail/index?id=${id}`);
  }
});
