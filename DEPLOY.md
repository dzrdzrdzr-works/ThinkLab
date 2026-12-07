# 运行与发布 ThinkLab

## 只想使用

双击 `docs/index.html` 即可离线练习。也可以把这个文件单独复制到其他设备，改名为 `ThinkLab.html`。单文件版无需服务器、安装程序或账号。将文件作为网页打开，避免用文档预览器打开。

网页版可以添加到主屏幕或安装为应用，具体入口取决于浏览器。第一次联网加载并完成离线缓存后，可以断网重开。需要一直保留一份固定版本时，请下载单文件版。

答题记录留在浏览器中。不同设备、浏览器、网站地址和本地文件可能使用不同存储。隐私模式、清理站点数据或移动文件也可能丢失记录。切换前请导出备份，在目标页面导入。不要把个人备份提交进公开仓库。

## 本地修改与检查

在项目根目录运行以下命令。构建需要 Node.js 18 或更高版本，预览服务器使用 Python 3。无需安装 npm 依赖。

```sh
node build.cjs
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开 <http://127.0.0.1:8000/>。如果 Windows 使用 Python 启动器，可将 `python` 换成 `py`。按 Ctrl+C 停止预览。直接双击 HTML 无法安装网页应用，安装和离线缓存需要 HTTPS 或受信任的本机地址。

编辑 `src/` 后重新构建。构建会重新生成首页、安装清单、图标和带内容版本号的缓存脚本。页面内联了题目、界面和样式，在线与离线使用同一份代码。网页加载时优先获取最新内容，网络不可用时读取上次成功安装的缓存。更新后重新打开页面即可使用新版本，已经下载的单文件须另行更新。

## 首次发布到 GitHub Pages

1. 将项目源码和构建后的 `docs/` 一起提交到你自己的 GitHub 项目仓库的 `main` 分支。免费个人账号可使用公开仓库。发布前检查提交中没有个人记录、密钥或本地配置。
2. 进入仓库的 **Settings → Pages → Build and deployment**。
3. 选择 **Deploy from a branch → main → /docs → Save**。
4. 等待 Pages 的部署任务完成。从设置页复制实际网址。默认项目网址形如 `https://用户名.github.io/仓库名/`。
5. 使用未登录的浏览器访问该网址，完成一次练习。下载单文件，断网后双击再试。另在网页版等待缓存完成，关闭页面、断网、重新访问相同地址，验证缓存。

后续更新时运行 `node build.cjs`，同时提交改过的源码和生成的 `docs/`，然后推送到 `main`。GitHub 会发布该目录。仅推送源码不会更新线上页面。

站点无需自购域名或业务后端。访问在线页面会向静态托管方请求网页资源。完全离线使用时，直接打开单文件。参考 [GitHub Pages 发布设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 可选的自动构建检查

如需检查提交是否遗漏了重新构建，可将下方内容保存为 `.github/workflows/check.yml`。它仅在临时环境重建并核对发布目录，无需写入权限，不修改仓库，也不会额外触发发布。默认发布方式无需此文件。

```yaml
name: Check static build
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: node build.cjs
      - run: test -z "$(git status --porcelain -- docs)"
```
