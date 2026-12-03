# 卷间

卷间是一个中文原创小说阅读网站，内置 6 部短篇和 18 个章节。读者可以按题材浏览、搜索作品、收藏到书架，并在同一浏览器里接着读。正文提供字号、行距和三种背景。

## 运行

使用 Node.js 20.19 或 22.12 及以上的受支持版本。

```sh
npm ci
npm run dev
```

本地开发地址为 `http://localhost:3000/`。执行 `npm run build` 生成 `dist/`，再用 `npm run preview` 本地验收生产构建。部署时将页面路由回退到 `index.html`，同时直接提供 `assets/` 与 `art/` 下的资源。

## 验收

```sh
npx playwright install --with-deps chromium firefox webkit
npm test
```

完整验收涵盖 Chromium 桌面和手机视口、Firefox 桌面与 WebKit 手机视口。Playwright 会用 `.playwright-dist/` 中的独立构建在端口 4173 启动验收预览。若环境已提供 Chromium，可以设定 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 后选择 `desktop` 和 `mobile` 项目执行。

## 内容与本地数据

- 书目位于 `src/data/catalog.js`，小说正文位于 `src/data/stories.js`。增补章节时沿用既有作品标识和章节编号，保留深链接及阅读进度。作品及署名为本项目创作的演示内容，插画由生成式图像工具制作后转换为响应式 WebP。
- 收藏、阅读历史与排版设置按记录写入当前浏览器的 `localStorage`。相同浏览器的标签页可同步这些数据，已有版本的数据会继续读取。浏览器阻止写入时，当前页面会话仍可使用这些功能。
- 开发、测试和发布由 `develop`、`test`、`main` 分支依次承接。

## 项目资料

- [立项、头脑风暴与迭代计划](docs/iteration-01.md)
- [产品需求文档](docs/prd.md)
- [用户故事与任务](docs/backlog.md)
- [Git 分支规范](docs/git-workflow.md)
- [验收与交付记录](docs/acceptance-01.md)
