# 章节修订交接验收

范围为 [R33](admin-prd.md) 与 [US-31](backlog.md)，基线 v0.13.0 `53bd1ce`，候选版本 v0.14.0。

1. 打开章节草稿页，核对新建及未保存输入时下载入口停用。保存、刷新后用键盘下载，检查作品标识、章号、原文和草稿段落。
2. 执行 `npm run review:chapter -- <修订文件.json>`，核对有效目标、改动提示和前后内容。对损坏文件、不支持的版本、无效段落、失效章节以及过期原文分别核对失败原因。
3. 从旧格式本地草稿升级后，检查原输入保留，对照并确认原文版本后可下载。重新保存过期草稿仍携带初始基线。另一标签页先保存时提示刷新。
4. 在 320px 视口核对操作可达。打开正式阅读页，核对标题和所有段落与仓库原文一致。
5. 用生产构建核对 `/aitxt/` 子路径上的草稿直达和下载，再回归全部浏览器配置。

## 验收证据

- `/aitxt/` 生产构建通过 320px 草稿深链接、键盘下载、正式原文核对和 axe 可访问性检查。
- [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) · [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) · [Pages 发布](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Amain)
