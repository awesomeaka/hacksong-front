# TruthTrace AI 后端接口对接文档

本文档用于对接前端页面和 Python 后端。当前前端接口适配文件位于 `src/analysisApi.js`，后端只要按本文档返回字段，就可以直接联调。

## 1. 接入方式

前端通过 Vite 环境变量决定是否调用真实后端：

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

如果不配置 `VITE_API_BASE_URL`，前端会自动走 Mock 数据，方便没有后端时演示页面。

配置后需要重启前端开发服务：

```bash
npm run dev
```

## 2. 通用约定

### 2.1 基础地址

```text
http://127.0.0.1:8000
```

实际地址以前端 `.env` 中的 `VITE_API_BASE_URL` 为准。

### 2.2 CORS

Python 后端需要允许前端开发地址跨域访问，常见 Vite 地址是：

```text
http://localhost:5173
http://127.0.0.1:5173
```

如果使用 FastAPI，可参考：

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### 2.3 返回格式

接口返回 JSON，编码使用 UTF-8。

推荐成功响应使用：

```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

前端目前也兼容直接返回业务对象，例如：

```json
{
  "task_id": "task_001",
  "status": "queued"
}
```

### 2.4 字段命名

前端同时兼容驼峰和下划线字段。后端推荐使用下划线风格：

```text
task_id
video_url
risk_score
risk_level
preview_url
play_url
poster_url
step_index
```

前端也兼容：

```text
taskId
videoUrl
riskScore
riskLevel
previewUrl
playUrl
posterUrl
stepIndex
```

## 3. 接口列表

```text
POST /api/analyze/video
GET  /api/analyze/progress/{task_id}
GET  /api/analyze/result/{task_id}
POST /api/analyze/chat
```

## 4. 创建视频分析任务

### 4.1 接口

```text
POST /api/analyze/video
```

### 4.2 请求类型

```text
multipart/form-data
```

### 4.3 请求参数

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `video_url` | string | 是 | 用户输入的抖音视频链接 |
| `file` | file | 否 | 用户上传的视频、文案或 JSON 附件 |

### 4.4 前端实际提交示例

```js
const formData = new FormData();
formData.append("video_url", videoLink);
formData.append("file", file);
```

### 4.5 成功响应

推荐：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "task_id": "task_20260510_0001",
    "status": "queued",
    "video_url": "https://v.douyin.com/xxxx/"
  }
}
```

也可直接返回：

```json
{
  "task_id": "task_20260510_0001",
  "status": "queued",
  "video_url": "https://v.douyin.com/xxxx/"
}
```

### 4.6 前端必需字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `task_id` | 是 | 后续查询进度和结果使用 |
| `status` | 否 | 可返回 `queued`、`running` 等 |
| `video_url` | 否 | 原视频链接，前端可用于展示 |

前端兼容 `task_id`、`taskId`、`id` 三种任务 ID 字段。

### 4.7 失败响应

建议使用非 2xx HTTP 状态码：

```json
{
  "code": 400,
  "message": "video_url is required"
}
```

前端会把响应文本显示为错误提示。

## 5. 查询分析进度

### 5.1 接口

```text
GET /api/analyze/progress/{task_id}
```

### 5.2 路径参数

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `task_id` | string | 是 | 创建任务时返回的任务 ID |

### 5.3 分析步骤

前端当前展示 5 个步骤，`step_index` 范围是 `0-4`。

| step_index | 展示文案 |
| --- | --- |
| `0` | 正在识别抖音链接... |
| `1` | 正在拉取原视频预览... |
| `2` | 正在提取画面与文案... |
| `3` | 正在评估虚假程度... |
| `4` | 正在检索可信来源... |

### 5.4 成功响应

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "task_id": "task_20260510_0001",
    "status": "running",
    "step_index": 2,
    "message": "正在提取画面与文案...",
    "done": false
  }
}
```

完成时：

```json
{
  "task_id": "task_20260510_0001",
  "status": "completed",
  "step_index": 4,
  "message": "分析完成",
  "done": true
}
```

### 5.5 前端完成判断

满足任一条件，前端都会认为任务完成，然后调用结果接口：

```text
done === true
status === "completed"
status === "done"
status === "success"
```

### 5.6 前端必需字段

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `step_index` | 推荐 | 当前步骤序号，范围 `0-4` |
| `message` | 推荐 | 当前进度提示文案 |
| `status` | 推荐 | 当前任务状态 |
| `done` | 推荐 | 是否完成 |

如果 `step_index` 缺失，前端会使用本地兜底步骤。

## 6. 获取分析结果

### 6.1 接口

```text
GET /api/analyze/result/{task_id}
```

### 6.2 路径参数

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `task_id` | string | 是 | 创建任务时返回的任务 ID |

### 6.3 成功响应

推荐完整结构：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "video": {
      "source_url": "https://v.douyin.com/xxxx/",
      "preview_url": "http://127.0.0.1:8000/static/videos/task_20260510_0001.mp4",
      "play_url": "http://127.0.0.1:8000/static/videos/task_20260510_0001.mp4",
      "poster_url": "http://127.0.0.1:8000/static/posters/task_20260510_0001.jpg",
      "duration": "01:20"
    },
    "overview": "系统已完成视频内容、字幕文案、表达方式与外部来源的联合分析，当前视频存在中等虚假信息风险，建议结合来源进一步复核。",
    "risk_level": "中等风险",
    "risk_score": 68,
    "segments": [
      {
        "id": "segment-1",
        "time": "00:00 - 00:15",
        "start_time": "00:00",
        "end_time": "00:15",
        "title": "开场钩子",
        "summary": "开场使用强结论式表达吸引注意，但没有说明信息来源。",
        "risk": "偏高",
        "score": 72,
        "source_refs": ["source-1", "source-2"]
      },
      {
        "id": "segment-2",
        "time": "00:16 - 00:40",
        "start_time": "00:16",
        "end_time": "00:40",
        "title": "核心论述",
        "summary": "核心观点包含绝对化描述，需要和可信来源进行交叉验证。",
        "risk": "中等",
        "score": 64,
        "source_refs": ["source-2"]
      }
    ],
    "reasons": [
      "文案使用强确定性表述，但缺少明确出处。",
      "视频片段存在情绪化引导和转化型话术。",
      "关键信息需要外部来源进一步确认。"
    ],
    "sources": [
      {
        "id": "source-1",
        "name": "国家市场监督管理总局",
        "url": "https://www.samr.gov.cn/",
        "excerpt": "可用于核验消费、广告与市场监管相关公开信息。"
      },
      {
        "id": "source-2",
        "name": "中国互联网联合辟谣平台",
        "url": "https://www.piyao.org.cn/",
        "excerpt": "可用于查询公开辟谣与事实核查内容。"
      }
    ],
    "api_notes": [
      "POST /api/analyze/video",
      "GET /api/analyze/progress/:taskId",
      "GET /api/analyze/result/:taskId",
      "POST /api/analyze/chat"
    ]
  }
}
```

### 6.4 前端使用字段

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `video.source_url` | string | 推荐 | 原视频链接 |
| `video.preview_url` | string | 否 | 可播放视频地址，优先用于 `<video>` |
| `video.play_url` | string | 否 | 可播放视频地址，`preview_url` 为空时使用 |
| `video.poster_url` | string | 否 | 视频封面图 |
| `video.duration` | string | 否 | 视频时长 |
| `overview` | string | 是 | 总体分析结论 |
| `risk_level` | string | 是 | 风险等级 |
| `risk_score` | number | 是 | 总体风险分数，建议 `0-100` |
| `segments` | array | 是 | 视频片段分析 |
| `reasons` | array | 是 | 风险原因列表 |
| `sources` | array | 是 | 溯源网站列表 |
| `api_notes` | array | 否 | 页面底部展示的接口说明 |

### 6.5 segments 字段

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 推荐 | 片段 ID |
| `time` | string | 推荐 | 页面展示用时间范围 |
| `start_time` | string | 否 | 片段开始时间 |
| `end_time` | string | 否 | 片段结束时间 |
| `title` | string | 是 | 片段标题 |
| `summary` | string | 是 | 片段摘要 |
| `risk` | string | 是 | 片段风险等级 |
| `score` | number | 是 | 片段风险分数，建议 `0-100` |
| `source_refs` | array | 否 | 关联的来源 ID |

前端会优先使用 `time`。如果没有 `time`，会使用 `start_time` 和 `end_time` 拼接。

### 6.6 sources 字段

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 推荐 | 来源 ID，可被片段引用 |
| `name` | string | 是 | 网站或来源名称 |
| `url` | string | 是 | 可点击跳转链接 |
| `excerpt` | string | 推荐 | 来源说明或命中的证据摘要 |

前端也兼容：

```text
title -> name
link -> url
snippet / description -> excerpt
```

### 6.7 video 播放说明

如果后端返回 `preview_url` 或 `play_url`，前端会直接渲染 HTML `<video controls>`。

建议后端返回可被浏览器直接访问的视频资源地址，例如：

```text
http://127.0.0.1:8000/static/videos/task_20260510_0001.mp4
```

需要注意：

```text
1. 视频资源也要允许 CORS。
2. 推荐 mp4/h264，浏览器兼容性更好。
3. 如果暂时没有视频资源，可以不返回 preview_url 和 play_url，前端会显示占位预览。
```

## 7. 进一步问答

### 7.1 接口

```text
POST /api/analyze/chat
```

### 7.2 请求类型

```text
application/json
```

### 7.3 请求参数

```json
{
  "task_id": "task_20260510_0001",
  "question": "具体虚假的原因是什么？"
}
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `task_id` | string | 是 | 分析任务 ID |
| `question` | string | 是 | 用户追问内容 |

### 7.4 成功响应

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "answer": "主要风险来自三个方面：第一，视频文案使用强确定性表达；第二，关键结论缺少可验证来源；第三，部分片段存在情绪化引导。建议优先查看 00:00 - 00:15 和 00:16 - 00:40 两个片段。",
    "sources": [
      {
        "name": "中国互联网联合辟谣平台",
        "url": "https://www.piyao.org.cn/",
        "excerpt": "用于辅助核验公开辟谣和事实核查内容。"
      }
    ]
  }
}
```

也可直接返回：

```json
{
  "answer": "主要风险来自文案强结论表达和证据链不完整。",
  "sources": []
}
```

### 7.5 前端使用字段

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `answer` | string | 是 | AI 回答内容 |
| `sources` | array | 否 | 回答关联的溯源网站 |

前端也兼容 `text`、`message` 作为回答字段。

## 8. 错误处理约定

建议后端错误统一返回非 2xx 状态码。

### 8.1 参数错误

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json
```

```json
{
  "code": 400,
  "message": "video_url is required"
}
```

### 8.2 任务不存在

```http
HTTP/1.1 404 Not Found
Content-Type: application/json
```

```json
{
  "code": 404,
  "message": "task not found"
}
```

### 8.3 分析失败

```http
HTTP/1.1 500 Internal Server Error
Content-Type: application/json
```

```json
{
  "code": 500,
  "message": "video analysis failed"
}
```

前端会把错误信息展示在页面上。

## 9. 推荐 Python 后端任务状态

推荐任务状态：

```text
queued
running
completed
failed
```

前端轮询逻辑：

```text
1. 用户点击“进行分析”
2. 前端 POST /api/analyze/video 创建任务
3. 前端拿到 task_id
4. 前端轮询 GET /api/analyze/progress/{task_id}
5. progress 返回 completed/done/success 或 done=true
6. 前端调用 GET /api/analyze/result/{task_id}
7. 用户点击“进一步对话”
8. 前端 POST /api/analyze/chat
```

## 10. 最小可用返回示例

如果后端想先快速打通联调，最少实现以下字段即可。

### 10.1 POST /api/analyze/video

```json
{
  "task_id": "demo-task-1",
  "status": "queued"
}
```

### 10.2 GET /api/analyze/progress/demo-task-1

```json
{
  "task_id": "demo-task-1",
  "status": "completed",
  "step_index": 4,
  "message": "分析完成",
  "done": true
}
```

### 10.3 GET /api/analyze/result/demo-task-1

```json
{
  "overview": "当前视频存在中等风险，部分结论缺少可验证来源。",
  "risk_level": "中等风险",
  "risk_score": 68,
  "segments": [
    {
      "time": "00:00 - 00:15",
      "title": "开场片段",
      "summary": "该片段存在较强结论表达，需要进一步核验来源。",
      "risk": "偏高",
      "score": 72
    }
  ],
  "reasons": [
    "缺少明确来源。",
    "存在强确定性表达。"
  ],
  "sources": [
    {
      "name": "中国互联网联合辟谣平台",
      "url": "https://www.piyao.org.cn/",
      "excerpt": "用于辅助核验公开辟谣信息。"
    }
  ]
}
```

### 10.4 POST /api/analyze/chat

```json
{
  "answer": "主要原因是该视频中的关键结论缺少明确来源，且部分表达具有较强引导性。",
  "sources": [
    {
      "name": "中国互联网联合辟谣平台",
      "url": "https://www.piyao.org.cn/"
    }
  ]
}
```

## 11. 联调检查清单

后端完成后，按以下顺序验证：

```text
1. 启动 Python 后端，确认端口为 8000 或修改 VITE_API_BASE_URL。
2. 前端 `.env` 设置 VITE_API_BASE_URL=http://127.0.0.1:8000。
3. 重启 npm run dev。
4. 打开浏览器控制台，确认没有 CORS 报错。
5. 输入抖音链接，点击“进行分析”。
6. 确认 POST /api/analyze/video 返回 task_id。
7. 确认 GET /api/analyze/progress/{task_id} 最终返回 done=true。
8. 确认 GET /api/analyze/result/{task_id} 返回 risk_score、segments、sources。
9. 点击“进一步对话”，确认 POST /api/analyze/chat 返回 answer。
10. 如果返回 preview_url 或 play_url，确认页面可以播放视频。
```
