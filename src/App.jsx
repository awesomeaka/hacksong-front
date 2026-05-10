import React, { useEffect, useState } from 'react';

const capabilityCards = [
  {
    title: '结构化理解',
    text: '将非结构化视频信息整理成可检索、可复盘、可讨论的知识片段。',
  },
  {
    title: '观点提炼',
    text: '提取核心论点、表达倾向与关键转折，减少人工重复观看成本。',
  },
  {
    title: '时间轴笔记',
    text: '按片段组织信息，让团队更快定位上下文和判断依据。',
  },
];

function App() {
  const [page, setPage] = useState('home');
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const goDemo = () => {
    setPage('demo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHome = () => {
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="app-shell">
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="grid-overlay" />

      <nav className="topbar">
        <button className="brand word-shift" onClick={goHome} aria-label="返回 ClipMind AI 首页">
          <span className="brand-mark">C</span>
          <span>ClipMind AI</span>
        </button>

        <button
          className="theme-toggle"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label="切换浅色深色模式"
        >
          <span className="toggle-orbit" />
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </nav>

      {page === 'home' ? (
        <HomePage onStart={goDemo} />
      ) : (
        <DemoPage onBack={goHome} />
      )}
    </main>
  );
}

function HomePage({ onStart }) {
  return (
    <section className="page page-home">
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow word-shift">Video Intelligence / Marketing Signal</p>
          <h1 className="hero-title word-shift">让短视频从内容变成知识</h1>
          <p className="hero-subtitle word-shift">
            输入抖音链接，AI 自动解析视频内容，生成结构化摘要、关键观点与时间轴笔记。
          </p>

          <div className="hero-actions">
            <button className="primary-action" onClick={onStart}>
              开始体验
              <span className="action-arrow">→</span>
            </button>
            <a className="secondary-action" href="#capabilities">
              了解能力
            </a>
          </div>
        </div>

      </section>

      <section className="capability-band" id="capabilities" aria-label="ClipMind AI 能力概览">
        {capabilityCards.map((item) => (
          <article className="glass-card" key={item.title}>
            <h2 className="word-shift">{item.title}</h2>
            <p>{item.text}</p>
          </article>
        ))}
      </section>

      <div className="demo-entry">
        <button className="demo-button" onClick={onStart}>
          进入 Demo
          <span>→</span>
        </button>
      </div>
    </section>
  );
}

function DemoPage({ onBack }) {
  return (
    <section className="page page-demo">
      <div className="demo-layout">
        <section className="demo-copy">
          <p className="eyebrow word-shift">ClipMind AI Demo</p>
          <h1 className="demo-title word-shift">视频营销性甄别工作台</h1>
          <p className="demo-text">
            这里是后续功能页占位。当前版本仅展示前端页面结构、状态切换与视觉交互，暂不实现具体业务流程。
          </p>
          <button className="secondary-action back-action" onClick={onBack}>
            ← 返回首页
          </button>
        </section>

        <section className="workspace-card" aria-label="Demo 占位面板">
          <div className="workspace-toolbar">
            <span />
            <span />
            <span />
          </div>
          <div className="placeholder-block wide" />
          <div className="placeholder-grid">
            <div className="placeholder-block" />
            <div className="placeholder-block" />
          </div>
          <div className="placeholder-block tall" />
        </section>
      </div>
    </section>
  );
}

export default App;
