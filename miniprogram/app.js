const { cloud } = require("./platform");
const userStore = require("./stores/userStore");

App({
  globalData: {
    envId: "your-cloud-env-id"
  },
  onLaunch() {
    try {
      cloud.initCloud(this.globalData.envId);
      userStore.hydrate();
    } catch (e) {
      console.error("[app] onLaunch", e);
    }
  }
});
