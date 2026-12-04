# 管理端章节核对验收

范围为 [R30](admin-prd.md) 与 [US-28](backlog.md)，基线 v0.10.0 `9998f74`，交付版本 v0.11.0。

1. 在管理目录筛选作品，键盘打开章节数。按源目录顺序显示章号和标题，逐项检查读者侧链接。
2. 返回作品目录保留筛选词。320px 视口可操作，检查主区焦点和 axe 结果。
3. 可直接打开和刷新 `/aitxt/admin/works/:bookId/`。无效作品及无效管理路径显示返回作品目录链接。
4. 回归管理入口、读者本地数据隔离、离线阅读和现有全量测试。

## 验收证据

- 本地 Chromium 桌面、手机视口及 Firefox 共通过 96 项全量回归。新增的章节入口带作品名供读屏辨认，原目录测试改用精确的作品名链接。
- `/aitxt/` 发布构建为六部作品生成管理深链接。逐个在生产预览中直接打开并核对章节数和正式阅读路径，再验证刷新与返回目录。
- 四浏览器全量验收在 [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) 和 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) 按同一提交核对。
