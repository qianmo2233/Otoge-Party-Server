# Otoge Party (Server)

适用于微信小程序的音游窝计费(基于时间)解决方案。

本项目为后端，基于 [chanfana](https://github.com/cloudflare/chanfana) 和 [Hono](https://github.com/honojs/hono) 开发，可部署于 Cloudflare Worker，遵循 OpenAPI 3.1 规范。


## 快速上手

1. 注册一个 [Cloudflare Workers](https://workers.dev) 账号， 一般情况下免费方案足够使用。
2. Clone 仓库并执行 `npm install` 来安装依赖。
3. 执行 `wrangler login` 来登录账号。
4. 执行 `wrangler deploy` 来部署代码。

生产环境下，你需要一个**已备案的域名**解析到 worker 才能让小程序访问。

## 项目结构

- 路由定义: `src/index.ts`
- 业务端点定义: `src/endpoints/`
- 模型定义 `src/models/`


相关文档
- [chanfana documentation](https://chanfana.pages.dev/)
- [Hono documentation](https://hono.dev/docs)

## 开发

1. 执行 `wrangler dev` 来启动一个本地的后端实例。
2. 在浏览器中访问 `http://localhost:8787/` 来查看 API 文档，你可以直接在页面中测试接口。
3. 任何在 `src/` 文件夹下的修改都会触发热重载，但你需要手动刷新API文档页面。