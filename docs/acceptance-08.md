# 浏览器验收环境记录

| 项目 | 记录 |
| --- | --- |
| 版本 | v0.7.1 |
| 基线 | v0.7.0，`75f5889` |
| 范围 | [R19](prd.md) · [US-16](backlog.md) · T32、T33 |

## 基线证据

v0.7.0 的 `develop` 和 `main` 首次任务在 `playwright install --with-deps` 下载 Ubuntu 26.04 系统包时超时。对相同提交重跑后，两次均通过完整回归。[开发分支首轮](https://github.com/bjyueshifzy/aitxt/actions/runs/47192248555/attempts/1) · [主分支首轮](https://github.com/bjyueshifzy/aitxt/actions/runs/47196461163/attempts/1)

## 验收标准

1. CI 使用 `mcr.microsoft.com/playwright:v1.65.2-noble` 的固定镜像摘要。安装 npm 锁文件中的依赖后，直接运行浏览器测试。
2. 验证 Chromium 桌面、Chromium 手机视口、Firefox 和 WebKit 四个测试项目，覆盖阅读、书架、备份、离线和子路径部署。
3. `develop` 和 `test` 分别通过完整 CI 后，将该提交快进到 `main`，核对 GitHub Pages 的部署提交。

## 验收证据

- 官方注册表返回 `linux/amd64` 镜像清单。工作流摘要和锁文件中的 Playwright 版本已核对，`npm test -- --list` 列出四个项目共 100 项。`npm run build -- --base=/aitxt/` 通过。
- 本地 Chromium 桌面与手机视口、Firefox 项目合计通过 75 项回归。
- 云工作区网络拒绝了镜像层下载。镜像拉取、启动和四项目实测以 [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) 和 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) 为准。
- `develop` 首次容器验收中，Chromium 和 WebKit 共通过 75 项。Firefox 检查到容器默认用户与 `/github/home` 的所有者不同，因而拒绝启动。调整为使用镜像内拥有该目录的 `pwuser`，并对调整后的候选重新执行完整 CI。[首轮容器验收](https://github.com/bjyueshifzy/aitxt/actions/runs/47214140628)
