// بيشتغل في `npm start` بس (CRA بيقراه تلقائي): /api و /uploads → الـ API المحلي
// عشان الواجهة والـ API يبقوا على نفس الدومين والكوكي (HttpOnly) يتبعت.
const { createProxyMiddleware } = require("http-proxy-middleware");

const target = process.env.REACT_APP_DEV_API_URL || "https://localhost:7217";

module.exports = function (app) {
  app.use(
    createProxyMiddleware(["/api", "/uploads"], {
      target,
      changeOrigin: true,
      secure: false, // شهادة localhost الخاصة بـ dotnet
      cookieDomainRewrite: "",
    }),
  );
};
