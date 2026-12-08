# 余响衰减项目规格

声学测量员从房间脉冲 WAV 定位直达声、估计尾段噪声、反向积分并拟合衰减区间，导出量测及缺测证据。 噪声截断前若达不到 −35 dB，保留 T20 可用而 T30 缺测。

打开 PCM 16 位房间脉冲 WAV。在自动定位后可标记直达声的毫秒值，按宽带或频带查看结果。 支持 8–48 kHz、单/双声道、约 0.33–8 秒录音。在 JSON 中可切换源声道和频带。

## 接口与职责

- `runtime.js` 定义产品 API 路径和端口。`server/` 管理请求边界、静态资源和 JSON 响应。
- `domain/evaluate.js` 组装业务结果，领域模块各自负责状态、信号、几何或图像运算。
- `web/` 管理输入、交互、Canvas 和文件输出。每次计算使用提交时的输入，页面忽略已被新请求替代的旧结果。
- `tools/` 校验构建，并从计算入口和 HTTP 入口运行内置样例。

生产接口为 `GET /api/room-tail/sample` 和 `POST /api/room-tail/evaluate`。反向积分曲线、尾噪截断、削顶、EDT/T20/T30、清晰度和 JSON 报告。

## 复测对照

`POST /api/room-tail/compare` 接收 `{ reference, observed }`，两份输入分别使用 `/evaluate` 的字段；此接口的正文上限为 6 MiB。

两份脉冲分别定位直达声和拟合，每个频带与估计窗口独立对照。 把静音或无效拟合当成零会制造虚假的衰减变化。

验证命令为 `npm run verify:http`。

## 可观察工作流

| 工作流 | 成功结果 | 可见失败判据 | 校验 ID |
| --- | --- | --- | --- |
| 直达声检测 | 定位内置脉冲约 75 毫秒的起点 | 错选反射会让整条能量曲线移位 | `direct` |
| 人工标注 | 80 毫秒映射成 1280 样本并重算 | 标注量纲错会选择错误的积分区域 | `marked` |
| 无脉冲输入 | 低于可检测幅值时报告无直达且频带为空 | 给静音输出衰减时间会形成假结果 | `silence` |
| 频带对照 | 保留用户选择的频带顺序，分别计算噪底 | 共享带外噪底会改变单带量测 | `bands` |
| 尾噪截断 | 尾噪稳定后提前结束积分区间 | 把噪声尾当余响会延长衰减估计 | `cutoff` |
| 反向积分 | 曲线总体单调且样例能到 −35 dB 以下 | 积分方向错误会破坏可拟合区间 | `curve` |
| 拟合量测 | 宽带 EDT、T20、T30 接近 0.864 秒 | 观测区间混用会使三者的可用性误判 | `decays` |
| 削顶证据 | 样本削顶后报告削顶数和不可用拟合 | 饱和脉冲仍给常规指标会误导比较 | `clipped` |
| 早晚能量比 | 样例给出有限的清晰度指标 | 只算早段而无限延长晚段会夸大尾部噪声 | `clarity` |
| 声道频带校验 | 缺失声道与重复频带分别被拒绝 | 读取不存在的声道会构造空白测量 | `invalid_input` |

各检查可单独运行，例如 `node tools/workflows.js direct`，也可通过 `npm run verify` 执行全组。HTTP 检查和构建分别运行 `npm run verify:http` 与 `npm run build`。独立测试套件延后。

## 领域锚点

- `domain/read-wave.js` 通过 `readWave` 支撑 direct、silence、invalid_input。
- `domain/onset.js` 通过 `onset` 支撑 direct、marked、silence。
- `domain/evaluate.js` 通过 `evaluate` 支撑 direct、silence、clipped、invalid_input。
- `domain/config.js` 通过 `config` 支撑 marked、invalid_input。
- `domain/measure.js` 通过 `measure` 支撑 marked、bands、decays、clarity。
- `domain/band.js` 通过 `band` 支撑 bands、clarity。
- `domain/biquad.js` 通过 `bandpass` 支撑 bands。
- `domain/noise.js` 通过 `noiseFloor` 支撑 bands、cutoff。
- `domain/energy.js` 通过 `energyBins` 支撑 cutoff、curve。
- `domain/cutoff.js` 通过 `cutoff` 支撑 cutoff、curve。
- `domain/decay.js` 通过 `decay` 支撑 curve。
- `domain/window.js` 通过 `windows, select` 支撑 decays。
- `domain/regression.js` 通过 `regress` 支撑 decays。
- `domain/quality.js` 通过 `qualities` 支撑 decays、clipped。
- `domain/clipping.js` 通过 `clipping` 支撑 clipped。
- `domain/clarity.js` 通过 `clarity` 支撑 clarity。

## 多测次衰减一致性

用当前 WAV 加载另 2 至 5 份录音，填写一致测次下限及允许的最大差。单个请求上限 18 MiB。

`POST /api/room-tail/campaign` 接收 `{ captures, quorum, toleranceSeconds }`，每个测次含 `id` 与完整 `measurement`。按原始 PCM、采样率和声道判断录音身份。各频带和 EDT、T20、T30 独立评估，以唯一最大组的中位值作为达到法定多数的估计。重复 PCM 拒绝；并列组、差异过大或有效测次不足时扣留该指标并保留各测次原因。

- `domain/campaign.js` 校验独立测次，汇总各频带估计并记录覆盖情况。
- `domain/agreement.js` 按组内最大差求唯一最大一致组。
- `domain/capture-identity.js` 基于实际采样率、声道数和 PCM 内容识别重复录音。

- WAV 名称和封装变化不能为同一原始 PCM 增加票数。
- 先保留每个指标的测次失败原因，再在组内最大差约束下核对严格多数及并列。

运行 `npm run verify:depth` 通过 HTTP 检验本节规则和边界。
