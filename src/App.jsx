import React, { useEffect, useMemo, useRef, useState } from "react";

const capabilities = [
  {
    title: "视频内容理解",
    description: "自动提取视频语义，识别主题、观点和关键信息。",
    icon: "◈",
  },
  {
    title: "分段结构化摘要",
    description: "按照时间线拆解视频内容，生成清晰可读的知识卡片。",
    icon: "▦",
  },
  {
    title: "AI 知识重构",
    description: "将碎片化短视频转化为笔记、行动清单和复盘材料。",
    icon: "✦",
  },
];

const loadingSteps = ["正在识别视频链接…", "正在解析视频结构…", "正在生成结构化摘要…"];

const summaryData = {
  overview:
    "AI 已完成对该短视频的初步理解。系统将视频内容拆解为主题识别、结构分析、重点提取和时间轴摘要四个部分，帮助用户快速掌握视频核心信息。",
  segments: [
    {
      time: "00:00 - 00:15",
      text: "视频开头引入主题，并通过画面、字幕或旁白建立用户的初始理解。",
    },
    {
      time: "00:16 - 00:40",
      text: "视频进入核心内容部分，开始呈现主要观点、关键事件或操作步骤。",
    },
    {
      time: "00:41 - 01:05",
      text: "视频进一步补充细节信息，通过案例、解释或视觉元素强化表达效果。",
    },
    {
      time: "01:06 - 结束",
      text: "视频完成总结或引导，形成完整的信息闭环。",
    },
  ],
  insights: [
    "AI 可以将非结构化短视频转化为结构化知识。",
    "时间轴摘要能帮助用户快速定位重点片段。",
    "分段总结适合学习、复盘、内容管理和二次创作。",
    "后续可扩展为笔记导出、思维导图和行动清单生成。",
  ],
  future: ["可导出为笔记", "可生成思维导图", "可生成行动清单", "可定位高能片段"],
};

function App() {
  const [page, setPage] = useState("landing");
  const [theme, setTheme] = useState("dark");
  const [videoLink, setVideoLink] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isParsed, setIsParsed] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function parseVideo() {
    if (isParsing || !videoLink.trim()) {
      return;
    }

    window.clearInterval(stepTimerRef.current);
    window.clearTimeout(finishTimerRef.current);
    setIsParsing(true);
    setIsParsed(false);
    setIsPlaying(false);
    setLoadingIndex(0);

    stepTimerRef.current = window.setInterval(() => {
      setLoadingIndex((current) => Math.min(current + 1, loadingSteps.length - 1));
    }, 500);

    finishTimerRef.current = window.setTimeout(() => {
      window.clearInterval(stepTimerRef.current);
      setIsParsing(false);
      setIsParsed(true);
      setLoadingIndex(loadingSteps.length - 1);
    }, 1500);
  }

  return page === "landing" ? (
    <LandingPage theme={theme} onToggleTheme={toggleTheme} onStart={goDemo} />
  ) : (
    <DemoPage
      theme={theme}
      videoLink={videoLink}
      setVideoLink={setVideoLink}
      isParsing={isParsing}
      isParsed={isParsed}
      loadingText={loadingText}
      isPlaying={isPlaying}
      setIsPlaying={setIsPlaying}
      onToggleTheme={toggleTheme}
      onParse={parseVideo}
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
  return (
    <main className="app landing-page">
      <div className="page-grid" />
      <div className="landing-glow landing-glow-one" />
      <div className="landing-glow landing-glow-two" />

      <nav className="top-nav">
        <button type="button" className="brand" onClick={() => window.scrollTo({ top: 0 })}>
          <span className="brand-mark">C</span>
          <span>ClipMind AI</span>
        </button>
        <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
      </nav>

      <div className="landing-content">
        <section className="hero-section" id="product">
          <p className="hero-kicker">ClipMind AI</p>
          <h1>让短视频从内容变成知识</h1>
          <p className="hero-copy">
            输入抖音链接，AI 自动解析视频内容，生成结构化摘要、关键观点与时间轴笔记。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onStart}>
              开始体验 <span>→</span>
            </button>
          </div>
        </section>

        <section className="features-section" aria-label="ClipMind AI 能力">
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
  isParsing,
  isParsed,
  loadingText,
  isPlaying,
  setIsPlaying,
  onToggleTheme,
  onParse,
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
            <span className="brand-mark demo-mark">C</span>
            <h1>ClipMind AI Demo</h1>
          </div>
          <div className="demo-actions">
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              返回首页
            </button>
          </div>
        </header>

        <section className="input-panel">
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
              disabled={isParsing || !videoLink.trim()}
            >
              {isParsing ? "解析中…" : "AI 解析视频"}
            </button>
          </div>

          {isParsing && (
            <div className="loading-panel">
              <div className="loading-text">
                <span className="pulse-dot" />
                {loadingText}
              </div>
              <div className="loading-track">
                <div className="loading-fill" />
              </div>
            </div>
          )}
        </section>

        {isParsed && (
          <section className="result-stack">
            <VideoPlayer isPlaying={isPlaying} setIsPlaying={setIsPlaying} />
            <SummaryPanel />
          </section>
        )}
      </div>
    </main>
  );
}

function VideoPlayer({ isPlaying, setIsPlaying }) {
  return (
    <article className="video-card">
      <div className="card-header">
        <span>视频解析结果</span>
        <span className="status-pill">AI Ready</span>
      </div>
      <div className="video-stage">
        <div className="scan-lines" />
        <button
          type="button"
          className="play-button"
          onClick={() => setIsPlaying((current) => !current)}
          aria-label={isPlaying ? "暂停" : "播放"}
        >
          {isPlaying ? "Ⅱ" : "▶"}
        </button>
        <div className="video-progress">
          <div className="video-meta">
            <span>{isPlaying ? "Playing Preview" : "Ready to Preview"}</span>
            <span>01:20</span>
          </div>
          <div className="progress-track">
            <div className={isPlaying ? "progress-fill playing" : "progress-fill"} />
          </div>
        </div>
      </div>
    </article>
  );
}

function SummaryPanel() {
  return (
    <article className="summary-panel">
      <div className="summary-header">
        <div>
          <div className="ai-label">
            Generated by AI
            <span className="typing-cursor" />
          </div>
          <h2>AI 摘要总结</h2>
        </div>
        <div className="summary-tags">
          <span>Mock Data</span>
          <span>No API</span>
        </div>
      </div>

      <section className="summary-block">
        <h3>总体总结</h3>
        <p>{summaryData.overview}</p>
      </section>

      <section className="summary-section">
        <h3>分段摘要</h3>
        <div className="segment-grid">
          {summaryData.segments.map((segment) => (
            <div className="segment-card" key={segment.time}>
              <p className="segment-time">{segment.time}</p>
              <p>{segment.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="summary-block">
        <h3>关键观点</h3>
        <div className="insight-grid">
          {summaryData.insights.map((insight) => (
            <div className="insight-item" key={insight}>
              <span />
              <p>{insight}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="future-tags">
        {summaryData.future.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </footer>
    </article>
  );
}

export default App;
