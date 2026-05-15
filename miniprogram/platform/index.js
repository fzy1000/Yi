// 平台层统一出口。业务代码只需要 require("../platform")。
module.exports = {
  cloud: require("./cloud"),
  storage: require("./storage"),
  ui: require("./ui"),
  nav: require("./navigation"),
  media: require("./media"),
  auth: require("./auth")
};
