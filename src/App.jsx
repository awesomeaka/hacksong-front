import React, { useEffect, useMemo, useRef, useState } from "react";

const capabilities = [
  {
  title: "视频语义识别",
  description: "提取画面、字幕与文案中的关键信息，识别视频主题、核心观点与风险表述。",
  icon: "◈",
},
{
  title: "片段级风险分析",
  description: "按照时间线拆解视频内容，定位高风险片段，并生成对应摘要与虚假程度判断。",
  icon: "▦",
},
{
  title: "可信来源溯源",
  description: "将视频内容与权威来源进行交叉验证，辅助判断信息真实性并提供可追溯证据。",
  icon: "✦",
},

];

const loadingSteps = [
  "正在识别抖音链接…",
  "正在拉取原视频预览…",
  "正在提取画面与文案…",
  "正在评估营销性与虚假程度…",
  "正在检索可信来源…",
];

const analysisData = {
  overview: "系统已完成视频内容、字幕文案、表达方式与外部来源的联合分析。当前样例结果用于展示前端结构，后续可接入 Python 后端返回真实判断。",
  riskLevel: "中等风险",
  riskScore: 68,
  segments: [
    {
      time: "00:00 - 00:15",
      title: "开场钩子",
      summary: "开场通过强结论式表达快速吸引注意，缺少来源说明。",
      risk: "偏高",
      score: 72,
    },
    {
      time: "00:16 - 00:40",
      title: "核心论述",
      summary: "核心观点包含绝对化描述，需要和可信来源进行交叉验证。",
      risk: "中等",
      score: 64,
    },
    {
      time: "00:41 - 01:05",
      title: "证据呈现",
      summary: "画面和文案存在强化说服倾向，但证据链仍不完整。",
      risk: "中等",
      score: 59,
    },
    {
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
    { name: "国家市场监督管理总局", url: "https://www.samr.gov.cn/" },
    { name: "中国互联网联合辟谣平台", url: "https://www.piyao.org.cn/" },
    { name: "中国消费者协会", url: "https://www.cca.cn/" },
  ],
  apiNotes: [
    "POST /api/analyze/video",
    "GET /api/analyze/progress/:taskId",
    "GET /api/analyze/result/:taskId",
    "POST /api/analyze/chat",
  ],
};

function App() {
  const [page, setPage] = useState("landing");
  const [theme, setTheme] = useState("dark");
  const [videoLink, setVideoLink] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isParsed, setIsParsed] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const stepTimerRef = useRef(null);
  const finishTimerRef = useRef(null);

  const loadingText = useMemo(() => loadingSteps[loadingIndex], [loadingIndex]);

  useEffect(() => {
    return () => {
      window.clearInterval(stepTimerRef.current);
      window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  function goDemo() {
    setPage("demo");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goLanding() {
    window.clearInterval(stepTimerRef.current);
    window.clearTimeout(finishTimerRef.current);
    setPage("landing");
    setIsParsing(false);
    setIsPlaying(false);
    setIsChatOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function parseVideo() {
    if (isParsing) {
      return;
    }

    if (!videoLink.trim()) {
      setVideoLink("https://v.douyin.com/demo-placeholder/");
    }

    window.clearInterval(stepTimerRef.current);
    window.clearTimeout(finishTimerRef.current);
    setIsParsing(true);
    setIsParsed(false);
    setIsPlaying(false);
    setIsChatOpen(false);
    setChatMessages([]);
    setLoadingIndex(0);

    stepTimerRef.current = window.setInterval(() => {
      setLoadingIndex((current) => Math.min(current + 1, loadingSteps.length - 1));
    }, 620);

    finishTimerRef.current = window.setTimeout(() => {
      window.clearInterval(stepTimerRef.current);
      setIsParsing(false);
      setIsParsed(true);
      setLoadingIndex(loadingSteps.length - 1);
    }, 3100);
  }

  function submitQuestion() {
    if (!question.trim()) {
      return;
    }

    setChatMessages((current) => [
      ...current,
      {
        role: "user",
        text: question.trim(),
      },
      {
        role: "ai",
        text: "样例回答：该判断主要来自文案中的强承诺表达、片段中的营销引导，以及外部来源暂未形成完整证据闭环。后续接入 Python 后端后，这里会返回真实溯源证据和片段级解释。",
        sources: analysisData.sources,
      },
    ]);
    setQuestion("");
  }

  return page === "landing" ? (
    <LandingPage theme={theme} onToggleTheme={toggleTheme} onStart={goDemo} />
  ) : (
    <DemoPage
      theme={theme}
      videoLink={videoLink}
      setVideoLink={setVideoLink}
      uploadedFile={uploadedFile}
      setUploadedFile={setUploadedFile}
      isParsing={isParsing}
      isParsed={isParsed}
      loadingText={loadingText}
      loadingIndex={loadingIndex}
      isPlaying={isPlaying}
      setIsPlaying={setIsPlaying}
      isChatOpen={isChatOpen}
      setIsChatOpen={setIsChatOpen}
      question={question}
      setQuestion={setQuestion}
      chatMessages={chatMessages}
      onToggleTheme={toggleTheme}
      onParse={parseVideo}
      onSubmitQuestion={submitQuestion}
      onBack={goLanding}
    />
  );
}

function ThemeToggle({ theme, onToggleTheme }) {
  return (
    <button type="button" className="theme-toggle" onClick={onToggleTheme} aria-label="切换浅色深色模式">
      <span className="theme-toggle-dot" />
      {theme === "dark" ? "浅色模式" : "深色模式"}
    </button>
  );
}

function LandingPage({ theme, onToggleTheme, onStart }) {
  const title = "视频信息真假溯源";
  const [activeGap, setActiveGap] = useState(null);

  function handleTitleMove(event) {
    const letters = Array.from(event.currentTarget.querySelectorAll(".split-title-letter"));
    const gaps = [];

    for (let index = 0; index < letters.length - 1; index += 1) {
      const leftRect = letters[index].getBoundingClientRect();
      const rightRect = letters[index + 1].getBoundingClientRect();
      gaps.push({
        index,
        x: (leftRect.right + rightRect.left) / 2,
        y: (leftRect.top + leftRect.bottom + rightRect.top + rightRect.bottom) / 4,
      });
    }

    const nearest = gaps.reduce(
      (best, gap) => {
        const distance = Math.hypot(event.clientX - gap.x, event.clientY - gap.y);
        return distance < best.distance ? { index: gap.index, distance } : best;
      },
      { index: null, distance: Number.POSITIVE_INFINITY },
    );

    setActiveGap(nearest.distance < 80 ? nearest.index : null);
  }

  return (
    <main className="app landing-page">
      <div className="page-grid" />
      <div className="landing-glow landing-glow-one" />
      <div className="landing-glow landing-glow-two" />

      <nav className="top-nav">
        <button type="button" className="brand" onClick={() => window.scrollTo({ top: 0 })}>
          <span className="brand-mark">T</span>
          <span>TruthTrace AI</span>
        </button>
        <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
      </nav>

      <div className="landing-content">
        <section className="hero-section" id="product">
          <p className="hero-kicker">TruthTrace AI</p>
          <h1 className="split-title" onMouseMove={handleTitleMove} onMouseLeave={() => setActiveGap(null)}>
            {Array.from(title).map((letter, index) => (
              <span
                className="split-title-letter"
                data-split-side={
                  activeGap === null ? undefined : index <= activeGap ? "left" : "right"
                }
                data-split-edge={activeGap === index ? "true" : undefined}
                key={`${letter}-${index}`}
              >
                {letter}
              </span>
            ))}
          </h1>
          <p className="hero-copy">
            输入抖音视频链接，AI 自动解析视频内容，生成视频摘要、与可疑信息片段。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onStart}>
              开始体验 <span>→</span>
            </button>
          </div>
        </section>

        <section className="features-section" aria-label="TruthTrace AI 能力">
          {capabilities.map((item) => (
            <article className="feature-card" key={item.title}>
              <div className="feature-icon">{item.icon}</div>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

function DemoPage({
  theme,
  videoLink,
  setVideoLink,
  uploadedFile,
  setUploadedFile,
  isParsing,
  isParsed,
  loadingText,
  loadingIndex,
  isPlaying,
  setIsPlaying,
  isChatOpen,
  setIsChatOpen,
  question,
  setQuestion,
  chatMessages,
  onToggleTheme,
  onParse,
  onSubmitQuestion,
  onBack,
}) {
  return (
    <main className="app demo-page">
      <div className="page-grid demo-grid" />
      <div className="demo-glow demo-glow-one" />
      <div className="demo-glow demo-glow-two" />

      <div className="demo-shell">
        <header className="demo-header">
          <div className="demo-title">
            <span className="brand-mark demo-mark">T</span>
            <h1>TruthTrace AI Demo</h1>
          </div>
          <div className="demo-actions">
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              返回首页
            </button>
          </div>
        </header>

        <section className="input-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Video Verification</span>
              <h2>抖音链接分析</h2>
            </div>
            <span className="api-pill">Python API Ready</span>
          </div>

          <div className="input-row">
            <input
              value={videoLink}
              onChange={(event) => setVideoLink(event.target.value)}
              placeholder="请输入抖音视频链接，例如：https://v.douyin.com/xxxx/"
            />
            <button
              type="button"
              className="btn btn-accent"
              onClick={onParse}
              disabled={isParsing}
            >
              {isParsing ? "分析中…" : "进行分析"}
            </button>
          </div>

          <label className="upload-box">
            <input
              type="file"
              accept="video/*,.txt,.md,.json"
              onChange={(event) => setUploadedFile(event.target.files?.[0] ?? null)}
            />
            <span>上传视频/文案附件</span>
            <strong>{uploadedFile ? uploadedFile.name : "可选，用于后续 Python 后端分析"}</strong>
          </label>

          {isParsing && (
            <div className="loading-panel">
              <div className="loading-text">
                <span className="pulse-dot" />
                {loadingText}
              </div>
              <div className="progress-steps">
                {loadingSteps.map((step, index) => (
                  <span className={index <= loadingIndex ? "step-chip is-done" : "step-chip"} key={step}>
                    {step}
                  </span>
                ))}
              </div>
              <div className="loading-track">
                <div className="loading-fill" />
              </div>
            </div>
          )}
        </section>

        {(isParsing || isParsed) && (
          <VideoPlayer
            isPlaying={isPlaying}
            isParsed={isParsed}
            videoLink={videoLink}
            setIsPlaying={setIsPlaying}
          />
        )}

        {isParsed && (
          <section className="result-stack">
            <AnalysisPanel />
            <button type="button" className="btn btn-accent chat-open-button" onClick={() => setIsChatOpen((current) => !current)}>
              {isChatOpen ? "收起进一步对话" : "进一步对话"}
            </button>
            {isChatOpen && (
              <ChatPanel
                question={question}
                setQuestion={setQuestion}
                chatMessages={chatMessages}
                onSubmitQuestion={onSubmitQuestion}
              />
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function VideoPlayer({ isPlaying, isParsed, videoLink, setIsPlaying }) {
  return (
    <article className="video-card">
      <div className="card-header">
        <span>原视频预览</span>
        <span className="status-pill">{isParsed ? "Ready" : "Loading"}</span>
      </div>
      <div className="video-stage">
        <div className="scan-lines" />
        <div className="video-source-label">{videoLink || "等待视频链接"}</div>
        <button
          type="button"
          className="play-button"
          onClick={() => setIsPlaying((current) => !current)}
          aria-label={isPlaying ? "暂停" : "播放"}
        >
          {isPlaying ? "Ⅱ" : "▶"}
        </button>
        <div className="video-compact-copy">
          <strong>{isPlaying ? "正在播放原视频" : "原视频已就绪"}</strong>
          <p>真实视频源接入后，这里展示抖音原视频播放预览。</p>
          <div className="video-progress">
            <div className="video-meta">
              <span>{isPlaying ? "Playing Original Video" : "Original Video Preview"}</span>
              <span>01:20</span>
            </div>
            <div className="progress-track">
              <div className={isPlaying ? "progress-fill playing" : "progress-fill"} />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function AnalysisPanel() {
  return (
    <article className="summary-panel">
      <div className="summary-header">
        <div>
          <div className="ai-label">
            Marketing Risk Analysis
            <span className="typing-cursor" />
          </div>
          <h2>视频分析结果</h2>
        </div>
        <div className="summary-tags">
          <span>{analysisData.riskLevel}</span>
          <span>{analysisData.riskScore}%</span>
        </div>
      </div>

      <section className="summary-block">
        <h3>总体判断</h3>
        <p>{analysisData.overview}</p>
        <div className="risk-meter" aria-label={`虚假程度 ${analysisData.riskScore}%`}>
          <span style={{ width: `${analysisData.riskScore}%` }} />
        </div>
      </section>

      <section className="summary-section">
        <h3>视频片段与摘要</h3>
        <div className="segment-grid">
          {analysisData.segments.map((segment) => (
            <div className="segment-card" key={segment.time}>
              <p className="segment-time">{segment.time}</p>
              <h4>{segment.title}</h4>
              <p>{segment.summary}</p>
              <div className="segment-risk">
                <span>{segment.risk}</span>
                <strong>{segment.score}%</strong>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="summary-block">
        <h3>虚假/营销风险原因</h3>
        <div className="insight-grid">
          {analysisData.reasons.map((reason) => (
            <div className="insight-item" key={reason}>
              <span />
              <p>{reason}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="summary-block">
        <h3>溯源网站</h3>
        <div className="source-list">
          {analysisData.sources.map((source) => (
            <a href={source.url} key={source.url} target="_blank" rel="noreferrer">
              {source.name}
              <span>↗</span>
            </a>
          ))}
        </div>
      </section>

      <footer className="future-tags">
        {analysisData.apiNotes.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </footer>
    </article>
  );
}

function ChatPanel({ question, setQuestion, chatMessages, onSubmitQuestion }) {
  return (
    <article className="chat-panel">
      <div className="summary-header">
        <div>
          <div className="ai-label">Follow-up QA</div>
          <h2>进一步对话</h2>
        </div>
        <span className="status-pill">按需展开</span>
      </div>

      <div className="chat-messages">
        {chatMessages.length === 0 ? (
          <p className="empty-chat">可以追问：为什么判断为虚假？证据来自哪里？哪个片段风险最高？</p>
        ) : (
          chatMessages.map((message, index) => (
            <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>
              <p>{message.text}</p>
              {message.sources && (
                <div className="source-list compact">
                  {message.sources.map((source) => (
                    <a href={source.url} key={source.url} target="_blank" rel="noreferrer">
                      {source.name}
                      <span>↗</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="chat-input-row">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="输入你的追问，例如：具体虚假的原因是什么？"
        />
        <button type="button" className="btn btn-accent" onClick={onSubmitQuestion} disabled={!question.trim()}>
          提问
        </button>
      </div>
    </article>
  );
}

export default App;
