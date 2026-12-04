# 卷间

卷间是一个中文原创小说阅读网站，内置 6 部短篇和 18 个章节。读者可以按题材浏览、搜索作品、收藏到书架，并回到每章读到的位置。正文提供字号、行距和三种背景，书架支持导出和恢复本地备份。

## 运行

使用 Node.js 20.19 或 22.12 及以上的受支持版本。

```sh
npm ci
npm run dev
```

本地开发地址为 `http://localhost:3000/`。执行 `npm run build` 生成 `dist/`，再用 `npm run preview` 本地验收生产构建。部署时将页面路由回退到 `index.html`，直接提供 `assets/`、`art/` 和 `offline-worker.js`。部署到绝对子路径时，构建和预览使用同一个 `--base`，例如 `npm run build -- --base /aitxt/`。

## 发布

推送到 `main` 后，GitHub Actions 先对该提交运行完整浏览器回归。测试全部通过后才构建 `/aitxt/` 站点、同步到 `gh-pages` 并请求 GitHub Pages 更新。测试失败时保留当前线上版本。也可以在 Actions 中对 `main` 手动运行 **Publish to GitHub Pages**，手动发布同样需要通过完整回归。[公开站点](https://bjyueshifzy.github.io/aitxt/)

## 验收

```sh
npx playwright install --with-deps chromium firefox webkit
npm test
```

完整验收涵盖 Chromium 桌面和手机视口、Firefox 桌面与 WebKit 手机视口。Playwright 会用 `.playwright-dist/` 中的独立构建在端口 4173 启动验收预览。若环境已提供 Chromium，可以设定 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 后选择 `desktop` 和 `mobile` 项目执行。

GitHub Actions 在预装浏览器和系统依赖的官方 Playwright 镜像中运行。升级锁文件中的 Playwright 时，同步更新 [CI 镜像的版本和摘要](.github/workflows/browser-tests.yml)。

## 内容与本地数据

- 书目位于 `src/data/catalog.js`，小说正文位于 `src/data/stories.js`。增补章节时沿用既有作品标识和章节编号，保留深链接及阅读进度。作品及署名为本项目创作的演示内容，插画由生成式图像工具制作后转换为响应式 WebP。
- 收藏、段落书签、逐章进度与排版设置保存在当前浏览器的 `localStorage`，同一浏览器的标签页同步更新。浏览器阻止写入时，数据可在当前页面会话使用。
- 用阅读工具中的「书签」标记当前段落，在「我的书架」的「段落书签」视图打开原文。回看过程中继续滚动会记录新读点。
- 从章节目录或阅读工具打开「搜索本书正文」，可按章节查看匹配片段并跳到原段落。只打开结果保留原续读点，继续滚动后记录新位置。
- 作品卡与章节目录显示字数。作品详情的「加入待读」可在书架的「待读」视图管理。
- 书架可本机导入不超过 2 MiB 的 TXT 或文字型 EPUB。关闭网络后可用已下载的离线版打开导入作品。换浏览器时先导入同一原始文件，再恢复相关读点和书签。
- 在「我的书架」的「书架备份」中可以导出 JSON 文件。格式 2 包含段落书签，格式 1 仍可恢复。恢复时可以单独选择收藏、书签、进度和阅读设置。
- HTTPS 或 localhost 上的生产构建提供「离线阅读」。在书架下载离线版后，可以断网打开作品与章节。移除离线版可释放内容缓存，阅读记录仍保存在浏览器。
- 开发、测试和发布由 `develop`、`test`、`main` 分支依次承接。功能和修复分支在本地合并后清理。

## 审阅章节修订

在管理端打开已有章节，保存草稿后选择「下载章节修订」。旧草稿可在「对照已发布」核对并确认原文版本，再下载交接。维护者在仓库检出中运行以下命令，核对目标章节和基线并查看改动。

```sh
npm run review:chapter -- ./卷间修订-letters-from-the-mist-1.json
```

如果原文已更新，请编辑核对新版原文后再次交接。校验通过的修订可继续走仓库评审和发布流程。

## 项目资料

- [第 2 轮立项、头脑风暴与计划](docs/iteration-02.md)
- [产品需求文档](docs/prd.md)
- [用户故事与任务](docs/backlog.md)
- [Git 分支规范](docs/git-workflow.md)
- [第 2 轮验收与复盘](docs/acceptance-02.md)
- [离线增量验收](docs/acceptance-03.md)
- [夜间迭代计划](docs/iteration-03.md)
- [章末续读验收](docs/acceptance-04.md)
- [书架筛选验收](docs/acceptance-05.md)
- [备份恢复选项验收](docs/acceptance-06.md)
- [按类别恢复备份验收](docs/acceptance-07.md)
- [浏览器验收环境记录](docs/acceptance-08.md)
- [移除阅读记录确认验收](docs/acceptance-09.md)
- [第 4 轮段落书签计划](docs/iteration-04.md) · [验收记录](docs/acceptance-10.md)
- [站点管理需求](docs/admin-prd.md) · [第 5 轮计划](docs/iteration-05.md) · [验收记录](docs/acceptance-11.md)
- [管理端章节核对验收](docs/acceptance-12.md)
- [本地章节草稿验收](docs/acceptance-13.md)
- [章节草稿对照验收](docs/acceptance-14.md)
- [第 6 轮章节修订交接计划](docs/iteration-06.md) · [验收记录](docs/acceptance-15.md)
- [第 7 轮静态阅读站计划](docs/iteration-07.md) · [验收记录](docs/acceptance-16.md)
- [首轮计划](docs/iteration-01.md) · [首轮验收与交付记录](docs/acceptance-01.md)
