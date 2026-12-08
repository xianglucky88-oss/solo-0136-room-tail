# 余响衰减

声学测量员从房间脉冲 WAV 定位直达声、估计尾段噪声、反向积分并拟合衰减区间，导出量测及缺测证据。

## 运行

需要 Linux 上的 Node.js 22 或更高版本。前端使用浏览器原生 HTML、CSS、JavaScript 和 Canvas，服务端使用 Node.js 标准库。安装好运行时即可执行下列命令。

```sh
npm run build
npm start
```

在浏览器打开 `http://127.0.0.1:4136`。服务默认绑定回环地址，开发时可通过 `HOST` 和 `PORT` 环境变量调整。

## 操作

打开 PCM 16 位房间脉冲 WAV。在自动定位后可标记直达声的毫秒值，按宽带或频带查看结果。

产物包括反向积分曲线、尾噪截断、削顶、EDT/T20/T30、清晰度和 JSON 报告。

支持 8–48 kHz、单/双声道、约 0.33–8 秒录音。在 JSON 中可切换源声道和频带。

- `GET /api/room-tail/sample` 返回可直接编辑和重算的示例 JSON。
- `POST /api/room-tail/evaluate` 接收 `Content-Type: application/json` 的版本 1 输入，返回领域报告。
- 单次量测的请求正文最大 4 MiB。格式错误返回 400，业务输入不合法返回 422，超过正文大小返回 413。

## 复测对照

以当前量测为基准导入复测 WAV。复测可独立选择声道与直达声标记。每个频带显示 EDT、T20、T30，仅两侧都有效时给出差值。

`POST /api/room-tail/compare` 接收 `{ reference, observed }`，两份输入分别使用 `/evaluate` 的字段；此接口的正文上限为 6 MiB。

## 多测次衰减一致性

用当前 WAV 加载另 2 至 5 份录音，填写一致测次下限及允许的最大差。单个请求上限 18 MiB。

`POST /api/room-tail/campaign` 接收 `{ captures, quorum, toleranceSeconds }`，每个测次含 `id` 与完整 `measurement`。按原始 PCM、采样率和声道判断录音身份。各频带和 EDT、T20、T30 独立评估，以唯一最大组的中位值作为达到法定多数的估计。重复 PCM 拒绝；并列组、差异过大或有效测次不足时扣留该指标并保留各测次原因。

## 验证

```sh
npm run build
npm run verify
npm run verify:http
npm run verify:depth
```

构建命令校验源码语法并加载服务，工作流命令验证内置示例和输入边界，HTTP 检查从本地服务验证页面、资源、样例、计算和错误响应。独立测试套件延后。详见 [项目规格](PROJECT_SPEC.md)。
