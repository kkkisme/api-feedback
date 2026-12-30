# API Feedback SDK

SDK 监听浏览器中的 `fetch` 和 `XMLHttpRequest` 请求。业务代码决定何时显示「立即反馈！」，用户点击「发送」后才会上传问题描述、相关接口记录和可选截图。

## 快速接入

配置好 `@linsy-utils` 的 npm 私库访问权限后，安装 SDK。

```bash
npm install @linsy-utils/api-feedback
```

在 `document.body` 就绪后初始化一次。请替换示例中的应用标识和提交地址。

```ts
import { installApiFeedback } from '@linsy-utils/api-feedback';

const feedback = installApiFeedback({
  appId: 'order-center',
  endpoint: '/api/feedback',
  shouldShowFeedback: ({ response }) => response?.status === 500
});
```

上例仅在接口返回 **HTTP 500** 时显示「立即反馈！」。

## 配置速查

| 选项 | 默认值或要求 | 用途 |
| --- | --- | --- |
| `appId` | 必填 | 非空字符串，用于区分反馈来源 |
| `endpoint` | — | 接收反馈的接口地址。SDK 自动忽略该接口，避免重复触发 |
| `submit` | — | 自定义提交函数，优先于 `endpoint` |
| `shouldShowFeedback` | 不自动提示 | 根据请求、响应或异常决定是否提示，支持异步判断 |
| `themeColor` | 蓝色 | 设置反馈入口、弹窗标题栏渐变和提交按钮的主色 |
| `toastPosition` | 顶部居中 | 设置「立即反馈！」提示条距窗口边缘的距离，单位为 px |
| `labels` | 内置中文文案 | 按需覆盖文案，如 `{ toastAction: '反馈问题', submit: '提交' }` |
| `ignoreUrls` | `[]` | 忽略指定请求，数组元素支持字符串、正则或 `(url, context) => boolean` |
| `toastCooldownMs` | `30000` | 同一错误在冷却期内不重复提示或记录，单位为毫秒 |
| `maxBodyLength` | `8000` | 采集的单个文本字段超过此字符数时截断 |
| `redactKeys` | `[]` | 在内置脱敏字段基础上追加字段名，如 `['email', 'bankCardNo']` |

### 触发规则

未配置 `shouldShowFeedback` 时，SDK 不会自动提示。配置后，可根据 `request`、`response`、`responseBody` 和 `error` 决定是否提示。

- 返回 `false` 时跳过该请求。
- 返回 `true` 时记录该请求并显示默认提示。
- 返回原因对象可定制本次提示，如 `{ toastText: '服务器异常，需要反馈吗？' }`。对象会写入 `metadata.apiError[].businessReason`。

多个符合条件的接口错误会随同一次反馈提交。最小化可保留草稿和截图，关闭提示或反馈窗会清空待反馈的接口记录。

### 主题色

- 固定颜色用 `themeColor: '#007dff'`。
- 跟随页面主题用 `themeColor: '--primary-color'` 或 `themeColor: 'var(--primary-color)'`。变量值改变时，反馈窗会实时换色。

请将变量定义在 `:root` 或 `body` 上。反馈窗无法继承仅定义在 `#app` 内的变量。未配置、颜色无效或变量缺失时沿用默认配色。

### 提示位置

如果页面顶部已有错误消息，可以在 `installApiFeedback` 中设置 `toastPosition`，只移动「立即反馈！」提示条。反馈弹窗和最小化按钮的位置不变。

| 配置 | 显示位置 |
| --- | --- |
| 不传 | 顶部居中，距顶 24px，窗口宽度 ≤ 520px 时距顶 12px |
| `toastPosition: { top: 80 }` | 顶部居中，距顶 80px |
| `toastPosition: { top: 80, right: 24 }` | 右上角，距顶 80px、距右 24px |
| `toastPosition: { bottom: 32, left: 24 }` | 左下角，距底 32px、距左 24px |

边距使用非负数字，支持 `0`。未指定左右边距时水平居中，未指定上下边距时沿用默认距顶值。上下同时设置时以 `top` 为准，左右同时设置时以 `left` 为准。

如果边距过大或提示条会遮住最小化按钮，SDK 会自动调整提示位置。窗口变大后会恢复到设定的边距。

## 控制器方法

`installApiFeedback(options)` 返回控制器。再次安装会卸载上一个实例。

| 调用示例 | 作用 |
| --- | --- |
| `feedback.setUserInfo({ userId: 'u_123' })` | 登录后设置用户信息。每次调用完整替换，提交时取最新值 |
| `feedback.clearUserInfo()` | 退出登录或切换账号时清空用户信息 |
| `feedback.openFeedback()` | 手动打开反馈窗。可传入接口上下文替换当前待反馈的记录 |
| `feedback.uninstall()` | 移除界面并恢复原有的请求方法 |

## 提交反馈

发送反馈需配置 `endpoint` 或 `submit`。仅配置 `endpoint` 时，SDK 以 `POST` 发送 `multipart/form-data` 表单。**收到 HTTP 2xx 即视为成功**，SDK 不检查响应体。

| 表单字段 | 格式 | 内容 |
| --- | --- | --- |
| `feedbackText` | 必填文本 | 用户填写的问题描述 |
| `metadata` | 必填 JSON 字符串 | 应用标识、页面和设备信息、提交时间、可选的 `userInfo` 及接口记录数组 `apiError` |
| `screenshot` | 可选 PNG 文件 | 用户授权后截取的标签页画面，取消截图仍可提交文字 |

需要鉴权或判断业务状态码时，可配置 `submit` 回调。它接收 `{ formData, metadata, feedbackText, screenshot }`，其中 `metadata` 是对象。直接上传 `formData` 时让浏览器设置 `Content-Type`。提交失败时请抛出异常。

SDK 默认对 `token`、`password`、`mobile` 等字段脱敏。请避免在 URL、反馈正文和截图中包含敏感信息。

## 本地开发

使用 `.nvmrc` 指定的 Node.js 版本，在仓库根目录启动示例。

```bash
npm ci
npm run dev
```

打开[本地示例](http://localhost:5173/)，依次点击「模拟失败1」和「模拟失败2」，再提交一次反馈。页面会展示两条接口记录和提交参数，不会请求真实后端。可用「主题色」选择器实时换色。

| 任务 | 命令 |
| --- | --- |
| 类型检查与单元测试 | `npm run typecheck`、`npm test` |
| 构建 SDK 与示例 | `npm run build`、`npm run build:example` |
| 部署示例到 Vercel 预览或生产环境 | `npm run deploy:example`、`npm run deploy:example:prod` |
