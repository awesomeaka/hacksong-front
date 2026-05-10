import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  askAnalysisQuestion,
  getAnalysisProgress,
  getAnalysisResult,
  isMockMode,
  loadingSteps,
  startAnalysis,
} from "./analysisApi.js";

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

function App() {
  const [page, setPage] = useState("landing");
  const [theme, setTheme] = useState("dark");
  const [videoLink, setVideoLink] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [taskId, setTaskId] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isParsed, setIsParsed] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [progressMessage, setProgressMessage] = useState(loadingSteps[0]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const stepTimerRef = useRef(null);
  const finishTimerRef = useRef(null);

  const loadingText = useMemo(
    () => progressMessage || loadingSteps[loadingIndex],
    [loadingIndex, progressMessage],
  );

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function clearTimers() {
    window.clearInterval(stepTimerRef.current);
    window.clearTimeout(finishTimerRef.current);
  }

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  function goDemo() {
    setPage("demo");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goLanding() {
    clearTimers();
    setPage("landing");
    setIsParsing(false);
    setIsPlaying(false);
    setIsChatOpen(false);
    setErrorMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function parseVideo() {
    if (isParsing) {
      return;
    }

    const normalizedLink = videoLink.trim() || "https://v.douyin.com/demo-placeholder/";
    let localStep = 0;
    let finished = false;

    clearTimers();
    setVideoLink(normalizedLink);
    setTaskId("");
    setAnalysisResult(null);
    setIsParsing(true);
    setIsParsed(false);
    setIsPlaying(false);
    setIsChatOpen(false);
    setIsAnswering(false);
    setChatMessages([]);
    setLoadingIndex(0);
    setProgressMessage(loadingSteps[0]);
    setErrorMessage("");

    const finishAnalysis = async (nextTaskId) => {
      if (finished) {
        return;
      }

      finished = true;
      clearTimers();
      setLoadingIndex(loadingSteps.length - 1);
      setProgressMessage(loadingSteps[loadingSteps.length - 1]);

      try {
        const result = await getAnalysisResult(nextTaskId, { videoLink: normalizedLink });
        setAnalysisResult(result);
        setIsParsed(true);
      } catch (error) {
        setErrorMessage(`分析结果获取失败：${error.message}`);
      } finally {
        setIsParsing(false);
      }
    };

    try {
      const task = await startAnalysis({ videoLink: normalizedLink, file: uploadedFile });

      if (!task.taskId) {
        throw new Error("后端未返回 taskId");
      }

      setTaskId(task.taskId);

      stepTimerRef.current = window.setInterval(async () => {
        localStep = Math.min(localStep + 1, loadingSteps.length - 1);

        try {
          const progress = await getAnalysisProgress(task.taskId, localStep);
          setLoadingIndex(progress.stepIndex);
          setProgressMessage(progress.message);

          if (progress.done) {
            await finishAnalysis(task.taskId);
          }
        } catch {
          setLoadingIndex(localStep);
          setProgressMessage(loadingSteps[localStep]);
        }
      }, 650);

      finishTimerRef.current = window.setTimeout(
        () => {
          if (isMockMode) {
            finishAnalysis(task.taskId);
            return;
          }

          clearTimers();
          setIsParsing(false);
          setErrorMessage("分析等待超时，请确认 Python 后端进度接口是否正常返回 completed 状态。");
        },
        isMockMode ? 3800 : 90000,
      );
    } catch (error) {
      clearTimers();
      setIsParsing(false);
      setErrorMessage(`分析任务创建失败：${error.message}`);
    }
  }

  async function submitQuestion() {
    const nextQuestion = question.trim();

    if (!nextQuestion || isAnswering) {
      return;
    }

    setQuestion("");
    setIsAnswering(true);
    setChatMessages((current) => [
      ...current,
      {
        role: "user",
        text: nextQuestion,
      },
      {
        role: "ai",
        text: "正在结合视频片段、摘要和溯源结果生成回答...",
        pending: true,
      },
    ]);

    try {
      const answer = await askAnalysisQuestion({
        taskId,
        question: nextQuestion,
        videoLink,
        result: analysisResult,
      });

      setChatMessages((current) =>
        current.map((message) =>
          message.pending
            ? {
                role: "ai",
                text: answer.text,
                sources: answer.sources,
              }
            : message,
        ),
      );
    } catch (error) {
      setChatMessages((current) =>
        current.map((message) =>
          message.pending
            ? {
                role: "ai",
                text: `问答接口调用失败：${error.message}`,
              }
            : message,
        ),
      );
    } finally {
      setIsAnswering(false);
    }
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
      analysisResult={analysisResult}
      errorMessage={errorMessage}
      isParsing={isParsing}
      isParsed={isParsed}
      loadingText={loadingText}
      loadingIndex={loadingIndex}
      isPlaying={isPlaying}
      setIsPlaying={setIsPlaying}
      isChatOpen={isChatOpen}
      setIsChatOpen={setIsChatOpen}
      isAnswering={isAnswering}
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
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggleTheme}
      aria-label="切换浅色深色模式"
    >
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
            输入抖音视频链接，AI 自动解析视频内容，生成视频摘要、可疑片段与可信来源验证结果。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onStart}>
              开始体验
              <span>→</span>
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
  analysisResult,
  errorMessage,
  isParsing,
  isParsed,
  loadingText,
  loadingIndex,
  isPlaying,
  setIsPlaying,
  isChatOpen,
  setIsChatOpen,
  isAnswering,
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
            <span className="api-pill">
              {isMockMode ? "Mock API · 可接后端" : "Python API Connected"}
            </span>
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
              {isParsing ? "分析中..." : "进行分析"}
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

          {errorMessage && <div className="error-panel">{errorMessage}</div>}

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
            result={analysisResult}
            videoLink={videoLink}
            setIsPlaying={setIsPlaying}
          />
        )}

        {isParsed && analysisResult && (
          <section className="result-stack">
            <AnalysisPanel result={analysisResult} />
            <button
              type="button"
              className="btn btn-accent chat-open-button"
              onClick={() => setIsChatOpen((current) => !current)}
            >
              {isChatOpen ? "收起进一步对话" : "进一步对话"}
            </button>
            {isChatOpen && (
              <ChatPanel
                question={question}
                setQuestion={setQuestion}
                chatMessages={chatMessages}
                isAnswering={isAnswering}
                onSubmitQuestion={onSubmitQuestion}
              />
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function VideoPlayer({ isPlaying, isParsed, result, videoLink, setIsPlaying }) {
  const video = result?.video ?? {};
  const playableUrl = video.previewUrl || video.playUrl || "";
  const sourceLabel = video.sourceUrl || videoLink || "等待视频链接";
  const duration = video.duration || "01:20";

  return (
    <article className="video-card">
      <div className="card-header">
        <span>原视频预览</span>
        <span className="status-pill">{isParsed ? "Ready" : "Loading"}</span>
      </div>
      <div className={playableUrl ? "video-stage has-real-video" : "video-stage"}>
        <div className="scan-lines" />
        <div className="video-source-label">{sourceLabel}</div>
        {playableUrl ? (
          <video
            className="video-element"
            controls
            poster={video.posterUrl}
            src={playableUrl}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          >
            当前浏览器不支持视频播放。
          </video>
        ) : (
          <button
            type="button"
            className="play-button"
            onClick={() => setIsPlaying((current) => !current)}
            aria-label={isPlaying ? "暂停" : "播放"}
          >
            {isPlaying ? "Ⅱ" : "▶"}
          </button>
        )}
        <div className="video-compact-copy">
          <strong>{isPlaying ? "正在播放原视频" : "原视频已就绪"}</strong>
          <p>真实视频源接入后，这里会展示 Python 后端返回的视频预览地址或可播放资源。</p>
          <div className="video-progress">
            <div className="video-meta">
              <span>{playableUrl ? "Backend Video Source" : "Original Video Preview"}</span>
              <span>{duration}</span>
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

function AnalysisPanel({ result }) {
  return (
    <article className="summary-panel">
      <div className="summary-header">
        <div>
          <div className="ai-label">
            Veracity Risk Analysis
            <span className="typing-cursor" />
          </div>
          <h2>视频分析结果</h2>
        </div>
        <div className="summary-tags">
          <span>{result.riskLevel}</span>
          <span>{result.riskScore}%</span>
        </div>
      </div>

      <section className="summary-block">
        <h3>总体判断</h3>
        <p>{result.overview}</p>
        <RiskDashboard result={result} />
      </section>

      <section className="summary-section">
        <h3>视频片段与摘要</h3>
        <div className="segment-grid">
          {result.segments.map((segment) => (
            <div className="segment-card" key={segment.id || segment.time}>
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
          {result.reasons.map((reason) => (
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
          {result.sources.map((source) => (
            <a href={source.url} key={source.url} target="_blank" rel="noreferrer">
              <div>
                <strong>{source.name}</strong>
                {source.excerpt && <small>{source.excerpt}</small>}
              </div>
              <span>↗</span>
            </a>
          ))}
        </div>
      </section>

      <footer className="future-tags">
        {result.apiNotes.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </footer>
    </article>
  );
}

function RiskDashboard({ result }) {
  return (
    <div className="risk-dashboard" aria-label="视频片段风险仪表盘">
      <div className="risk-gauge">
        <div className="gauge-ring" style={{ "--score": result.riskScore }}>
          <span>{result.riskScore}</span>
          <small>风险指数</small>
        </div>
        <div className="gauge-copy">
          <strong>{result.riskLevel}</strong>
          <p>根据片段摘要、表达方式和溯源结果综合计算。数值越高，表示越需要人工复核。</p>
        </div>
      </div>

      <div className="risk-timeline">
        {result.segments.map((segment) => (
          <div className="risk-node" key={segment.id || segment.time}>
            <div className="risk-node-header">
              <span>{segment.time}</span>
              <strong>{segment.score}%</strong>
            </div>
            <div className="risk-node-track">
              <span style={{ width: `${segment.score}%` }} />
            </div>
            <p>{segment.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatPanel({ question, setQuestion, chatMessages, isAnswering, onSubmitQuestion }) {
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
            <div
              className={`chat-message ${message.role}${message.pending ? " pending" : ""}`}
              key={`${message.role}-${index}`}
            >
              <p>{message.text}</p>
              {message.sources && (
                <div className="source-list compact">
                  {message.sources.map((source) => (
                    <a href={source.url} key={source.url} target="_blank" rel="noreferrer">
                      <div>
                        <strong>{source.name}</strong>
                        {source.excerpt && <small>{source.excerpt}</small>}
                      </div>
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
        <button
          type="button"
          className="btn btn-accent"
          onClick={onSubmitQuestion}
          disabled={!question.trim() || isAnswering}
        >
          {isAnswering ? "生成中..." : "提问"}
        </button>
      </div>
    </article>
  );
}

export default App;
