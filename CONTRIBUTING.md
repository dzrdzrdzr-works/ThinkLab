# 参与 ThinkLab

反馈题目时，请提供实验名称、本轮编号、滑块数值、选项以及你认为有问题的推导。反馈界面时，请说明浏览器、设备和复现步骤。

## 修改和验证

- `src/game-theory.mjs` 负责场景、收益和答案，`src/game-theory-ui.js` 负责页面与交互。
- 新实验应写清参与者、行动顺序、可选动作、收益和要优化的目标。只改变滑块所对应的一个条件，其他数值保持可复现。明确等收益时的处理。
- 对新增实验独立核对收益或偏离条件。覆盖典型值与边界，不使用生成器自己的答案作为唯一判断依据。
- `docs/` 是构建产物。修改源码后，从仓库根目录运行以下命令。

```sh
node build.cjs
node tests/run.cjs
node tests/game-theory.mjs
node tests/browser.cjs
```

构建和模型检验需要 Node.js 18 或更新版本。浏览器回归需要 Node.js 22 或更新版本，默认在 Windows 使用 Edge，在 macOS 使用 Chrome，在 Linux 使用 `google-chrome`。可通过 `CHROME_BIN` 指定本机浏览器。测试启动独立的临时浏览器配置，不使用日常浏览器数据。
