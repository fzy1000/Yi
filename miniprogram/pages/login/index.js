const { ui, nav } = require("../../platform");
const auth = require("../../services/auth");

Page({
  data: {
    loading: false,
    agreed: true
  },
  onChangeAgree(e) {
    this.setData({ agreed: e.detail.value.length > 0 });
  },
  async onLoginTap() {
    if (this.data.loading) return;
    if (!this.data.agreed) {
      ui.toast("请先勾选协议");
      return;
    }
    this.setData({ loading: true });
    try {
      await auth.login();
      ui.success("登录成功");
      setTimeout(() => {
        nav.goToTab("/pages/items/index");
      }, 300);
    } catch (err) {
      ui.error(err);
    } finally {
      this.setData({ loading: false });
    }
  }
});
