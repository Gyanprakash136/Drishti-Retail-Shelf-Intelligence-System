import React, { useEffect, useRef } from 'react';

const RETAIL_EMOJIS = ['🛒', '🧴', '🥫', '🍫', '🧃', '🧹', '🥤', '🫙', '🍾', '🧂', '🥛', '🍪'];

function LandingPage({ onEnter }) {
  const canvasRef = useRef(null);
  const itemsRef = useRef([]);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);

    // Spawn retail items
    const spawn = () => ({
      x: Math.random() * W,
      y: -60 - Math.random() * 200,
      size: 18 + Math.random() * 28,
      speed: 0.6 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 0.4,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.03,
      opacity: 0.55 + Math.random() * 0.45,
      emoji: RETAIL_EMOJIS[Math.floor(Math.random() * RETAIL_EMOJIS.length)],
    });

    itemsRef.current = Array.from({ length: 40 }, spawn);

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      itemsRef.current.forEach((item, i) => {
        item.y += item.speed;
        item.x += item.drift;
        item.rotation += item.rotSpeed;

        if (item.y > H + 80) {
          itemsRef.current[i] = spawn();
          itemsRef.current[i].y = -60;
        }

        ctx.save();
        ctx.globalAlpha = item.opacity;
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rotation);
        ctx.font = `${item.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.emoji, 0, 0);
        ctx.restore();
      });

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="landing-root">
      <canvas ref={canvasRef} className="landing-canvas" />

      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      <div className="landing-hero">
        <div className="landing-badge">
          <span className="badge-dot" />
          Retail Shelf Intelligence Platform
        </div>

        <h1 className="landing-title">
          <span className="title-gradient">Drishti</span>
          <span className="title-sub">दृष्टि</span>
        </h1>

        <p className="landing-description">
          Upload a retail shelf image. Detect every product, cluster them by brand, 
          and generate instant shelf analytics — powered by YOLOv8 + Neural Embeddings.
        </p>

        <div className="landing-stats">
          <div className="stat-card">
            <span className="stat-value">~242ms</span>
            <span className="stat-label">Inference Speed</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-card">
            <span className="stat-value">YOLOv8n</span>
            <span className="stat-label">Detection Model</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-card">
            <span className="stat-value">KMeans+HSV</span>
            <span className="stat-label">Brand Grouping</span>
          </div>
        </div>

        <button className="landing-cta" onClick={onEnter}>
          <span className="cta-text">Launch Analyzer</span>
          <span className="cta-arrow">→</span>
        </button>

        <p className="landing-hint">No GPU required · Runs on CPU · Production-ready</p>
      </div>

      <div className="landing-scroll-hint">
        <div className="scroll-arrow" />
      </div>
    </div>
  );
}

export default LandingPage;
