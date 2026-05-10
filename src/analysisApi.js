export const loadingSteps = [
  "正在识别抖音链接...",
  "正在拉取原视频预览...",
  "正在提取画面与文案...",
  "正在评估虚假程度...",
  "正在检索可信来源...",
];

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const MOCK_TASK_ID = "mock-analysis-task";

export const isMockMode = !API_BASE_URL;

const defaultApiNotes = [
  "POST /api/analyze/video",
  "GET /api/analyze/progress/:taskId",
  "GET /api/analyze/result/:taskId",
  "POST /api/analyze/chat",
];

function delay(value, ms = 260) {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), ms);
  });
}

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `HTTP ${response.status}`);
  }

  return response.json();
}

function normalizeSource(source, index) {
  return {
    name: source.name || source.title || `可信来源 ${index + 1}`,
    url: source.url || source.link || "#",
    excerpt: source.excerpt || source.snippet || source.description || "",
  };
}

function normalizeSegment(segment, index) {
  const startTime = segment.startTime || segment.start_time || "00:00";
  const endTime = segment.endTime || segment.end_time || "结束";

  return {
    id: segment.id || `segment-${index + 1}`,
    time: segment.time || `${startTime} - ${endTime}`,
    title: segment.title || segment.label || `片段 ${index + 1}`,
    summary: segment.summary || segment.description || "等待后端返回片段摘要。",
    risk: segment.risk || segment.riskLevel || segment.risk_level || "待确认",
    score: Number(segment.score ?? segment.riskScore ?? segment.risk_score ?? 0),
    sourceRefs: segment.sourceRefs || segment.source_refs || [],
  };
}

function normalizeAnalysisResult(payload, fallbackVideoUrl) {
  const result = payload.result || payload.data || payload;
  const segments = Array.isArray(result.segments) ? result.segments.map(normalizeSegment) : [];
  const sources = Array.isArray(result.sources) ? result.sources.map(normalizeSource) : [];

  return {
    video: {
      sourceUrl: result.video?.sourceUrl || result.video?.source_url || result.videoUrl || result.video_url || fallbackVideoUrl,
      previewUrl: result.video?.previewUrl || result.video?.preview_url || result.previewUrl || result.preview_url || "",
      playUrl: result.video?.playUrl || result.video?.play_url || result.playUrl || result.play_url || "",
      posterUrl: result.video?.posterUrl || result.video?.poster_url || result.posterUrl || result.poster_url || "",
      duration: result.video?.duration || result.duration || "01:20",
    },
    overview: result.overview || result.summary || "后端已返回分析结果，等待补充总体判断。",
    riskLevel: result.riskLevel || result.risk_level || "待确认",
    riskScore: Number(result.riskScore ?? result.risk_score ?? result.score ?? 0),
    segments,
    reasons: Array.isArray(result.reasons) ? result.reasons : [],
    sources,
    apiNotes: Array.isArray(result.apiNotes) ? result.apiNotes : defaultApiNotes,
  };
}

function createMockAnalysisResult(videoLink) {
  return {
    video: {
      sourceUrl: videoLink,
      previewUrl: "",
      playUrl: "",
      posterUrl: "",
      duration: "01:20",
    },
    overview:
      "系统已完成视频内容、字幕文案、表达方式与外部来源的联合分析。当前结果来自前端模拟接口，后续可由 Python 后端返回真实判断。",
    riskLevel: "中等风险",
    riskScore: 68,
    segments: [
      {
        id: "segment-1",
        time: "00:00 - 00:15",
        title: "开场钩子",
        summary: "开场通过强结论式表达快速吸引注意，缺少来源说明。",
        risk: "偏高",
        score: 72,
      },
      {
        id: "segment-2",
        time: "00:16 - 00:40",
        title: "核心论述",
        summary: "核心观点包含绝对化描述，需要和可信来源进行交叉验证。",
        risk: "中等",
        score: 64,
      },
      {
        id: "segment-3",
        time: "00:41 - 01:05",
        title: "证据呈现",
        summary: "画面和文案存在强化说服倾向，但证据链仍不完整。",
        risk: "中等",
        score: 59,
      },
      {
        id: "segment-4",
        time: "01:06 - 结束",
        title: "结尾引导",
        summary: "结尾出现行动引导，具有明显营销转化意图。",
        risk: "偏高",
        score: 76,
      },
    ],
    reasons: [
      "文案使用强确定性表述，但缺少明确出处。",
      "视频片段存在情绪化引导和转化型话术。",
      "关键信息需要外部来源进一步确认。",
    ],
    sources: [
      {
        name: "国家市场监督管理总局",
        url: "https://www.samr.gov.cn/",
        excerpt: "可用于核验消费、广告与市场监管相关公开信息。",
      },
      {
        name: "中国互联网联合辟谣平台",
        url: "https://www.piyao.org.cn/",
        excerpt: "可用于查询公开辟谣与事实核查内容。",
      },
      {
        name: "中国消费者协会",
        url: "https://www.cca.cn/",
        excerpt: "可用于核验消费权益与风险提示信息。",
      },
    ],
    apiNotes: defaultApiNotes,
  };
}

export async function startAnalysis({ videoLink, file }) {
  if (isMockMode) {
    return delay({
      taskId: MOCK_TASK_ID,
      status: "queued",
      videoUrl: videoLink,
      fileName: file?.name || "",
    });
  }

  const formData = new FormData();
  formData.append("video_url", videoLink);

  if (file) {
    formData.append("file", file);
  }

  const payload = await apiFetch("/api/analyze/video", {
    method: "POST",
    body: formData,
  });

  return {
    taskId: payload.taskId || payload.task_id || payload.id,
    status: payload.status || "queued",
    videoUrl: payload.videoUrl || payload.video_url || videoLink,
  };
}

export async function getAnalysisProgress(taskId, fallbackStep = 0) {
  if (isMockMode) {
    const stepIndex = Math.min(fallbackStep, loadingSteps.length - 1);

    return delay(
      {
        taskId,
        stepIndex,
        message: loadingSteps[stepIndex],
        status: stepIndex >= loadingSteps.length - 1 ? "completed" : "running",
        done: stepIndex >= loadingSteps.length - 1,
      },
      120,
    );
  }

  const payload = await apiFetch(`/api/analyze/progress/${encodeURIComponent(taskId)}`);
  const rawStep = Number(payload.stepIndex ?? payload.step_index ?? fallbackStep);
  const stepIndex = Math.min(Math.max(rawStep, 0), loadingSteps.length - 1);
  const status = payload.status || "running";

  return {
    taskId,
    stepIndex,
    message: payload.message || payload.detail || loadingSteps[stepIndex],
    status,
    done: Boolean(payload.done) || ["completed", "done", "success"].includes(status),
  };
}

export async function getAnalysisResult(taskId, context = {}) {
  if (isMockMode) {
    return delay(createMockAnalysisResult(context.videoLink), 420);
  }

  const payload = await apiFetch(`/api/analyze/result/${encodeURIComponent(taskId)}`);
  return normalizeAnalysisResult(payload, context.videoLink);
}

export async function askAnalysisQuestion({ taskId, question, result }) {
  if (isMockMode) {
    return delay({
      text:
        "样例回答：该判断主要来自片段级风险分数、文案中的强确定性表达，以及溯源网站尚未形成完整证据闭环。接入 Python 后端后，这里会返回真实问答解释与对应来源。",
      sources: result?.sources || createMockAnalysisResult("").sources,
    });
  }

  const payload = await apiFetch("/api/analyze/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      task_id: taskId,
      question,
    }),
  });

  return {
    text: payload.text || payload.answer || payload.message || "后端已返回回答，但缺少 answer 字段。",
    sources: Array.isArray(payload.sources) ? payload.sources.map(normalizeSource) : [],
  };
}
