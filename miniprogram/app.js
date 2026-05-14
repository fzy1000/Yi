const { initCloud } = require("./utils/cloud");

App({
  globalData: {
    userInfo: null,
    openid: "",
    envId: "your-cloud-env-id"
  },
  onLaunch() {
    try {
      initCloud(this.globalData.envId);
    } catch (e) {
      console.error("[app] onLaunch", e);
    }
  }
});
