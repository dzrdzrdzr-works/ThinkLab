# 使用、备份和发布 ThinkLab

## 直接用

| 场景 | 做法 |
| --- | --- |
| 想立即体验 | 打开[在线版](https://dzrdzrdzr-works.github.io/ThinkLab/) |
| 想保存一份固定版本 | 下载 [v1.0.0 的 ThinkLab.html](https://github.com/dzrdzrdzr-works/ThinkLab/releases/download/v1.0.0/ThinkLab.html)，保存后用浏览器打开 |
| 已拿到源码 | 双击 `docs/index.html`，也可以单独复制该文件并改名为 `ThinkLab.html` |
| 想安装到桌面或手机主屏幕 | 联网打开在线版，在支持的浏览器菜单里选安装或添加到主屏幕，等待首次缓存完成后测试断网重开 |

在线版右上角也可下载**当前线上版本**的单文件。HTML 本身包含界面、脚本、题目生成和判分逻辑，无需账号、模型、密钥或服务器。若打开后只看到代码或静态文字，请确认扩展名为 `.html`，并用支持 JavaScript 的浏览器打开。

安装式网页应用（PWA）依赖浏览器支持、HTTPS 或受信任的本机地址。双击单文件可直接断网练习，但不能用文件地址安装 PWA。浏览器可能清理缓存，长期离线建议另存一份 HTML。

## 先备份，再换设备或版本

1. 在原来的浏览器和原来的地址打开「我的记录」，导出 JSON。下载离线 HTML 只保存程序。
2. 打开目标版本，进入「我的记录」，选择导入并合并。新版接受 `thinklab-1` 和 `thinklab-2` 两种格式，建议向新版迁移。
3. 核对最近一轮报告、收藏、实践笔记和复测安排。核对前保留原始备份。备份是明文，不要发到公开仓库。
4. 0.1 记录继续沿用原评分，旧错题也能复盘和换题练习。旧成绩不进入 1.0 的独立统计。

每个浏览器存储位置只保存**一轮未完成进度**。准备切换任务前可先完成当前轮或导出备份。两个设备都有不同的未完成活动时，合并会优先保留当前设备的活动。若同一轮在另一台设备上继续作答，导入较新进度需要替换本机已填写的草稿时会先征求确认。如果同一轮在两台设备上分别提交，产生互相冲突的答卷，导入会中止。此时请保留两份备份，分别查看。已提交记录合并去重。方法笔记和复测安排按各自保存时间合并，建议保持设备时钟准确。

在线版和本地文件、不同浏览器或设备通常有各自的数据。移动或重命名 HTML、清理站点数据、关闭隐私窗口、浏览器拒绝本地存储都可能导致记录不可用。遇到保存警告时，关闭页面前请导出。尽量只开一个作答页面，避免同时写入。复测提醒只在应用内显示，无需系统通知权限。

## 从源码构建

在仓库根目录运行。构建和测试需要 Node.js 18 或更新版本，无需安装 npm 包。本机 HTTP 预览示例另用 Python 3。

```sh
node build.cjs
node tests/run.cjs
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

访问 <http://127.0.0.1:8000/>。Windows 使用 Python 启动器时可把 `python` 换成 `py`。按 Ctrl+C 停止预览。仅测试单文件时，前两条执行完即可直接打开 `docs/index.html`。

编辑 `src/` 后重新构建。`build.cjs` 将脚本和样式内联进 `docs/index.html`，同时输出安装清单、图标和按内容更新版本的 `sw.js`。静态托管时保留整个 `docs/` 中各文件的相对位置，包括 `.nojekyll`。

## 发布到 GitHub Pages

本项目从 **main 分支的 /docs** 发布。维护者手动构建后，把源码与生成结果一起提交。仓库已有 [.github/workflows/check.yml](.github/workflows/check.yml)，推送和拉取请求会触发重建、测试及 `docs/` 差异检查。该检查只读，不代为提交或发布生成文件。

1. 首次为自己的仓库启用 Pages 时，进入 **Settings → Pages → Build and deployment**。
2. 选择 **Deploy from a branch → main → /docs → Save**。
3. 每次发布前运行构建和测试，核对待提交文件不含个人备份、笔记或密钥。将源码和生成的 `docs/` 一并提交并推送到 `main`。
4. 等待 Pages 部署完成，使用设置页显示的网址访问。只改 `src/` 不会更新已发布的页面。
5. 用未登录的浏览器完成一次在线作答。等待离线缓存安装后关闭页面，断网重新打开同一地址。另下载 HTML，在断网状态下双击，验证独立运行和备份导入。

网页通常优先请求在线资源，网络不可用时回退到已安装的缓存。若看到旧版，请联网重新打开并等待缓存更新。已下载的单文件不会自动升级。不要为更新程序直接清除站点数据，先备份个人记录。

## 发布独立版本

GitHub Release 与 Pages 分开维护。发布 1.0 时，在已通过测试的同一提交上使用标签 `v1.0.0`，将生成的 `docs/index.html` 原样复制为 `ThinkLab.html`，作为附件上传到[版本页](https://github.com/dzrdzrdzr-works/ThinkLab/releases/tag/v1.0.0)。发布后检查附件下载、断网运行和旧备份回看。后续版本分别使用新的标签。

更多平台设置见 [GitHub Pages 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
