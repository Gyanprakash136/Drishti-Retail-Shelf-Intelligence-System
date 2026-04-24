import React, { useState, useRef } from 'react';
import { detectProducts } from '../services/ApiService';

const LOADING_ITEMS = ['🛒', '🧴', '🥫', '🍫', '🧃'];
const GROUP_COLORS = ['#6366f1','#06b6d4','#a855f7','#f59e0b','#10b981','#ef4444','#3b82f6','#ec4899'];

function ServicesPage({ onBack }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [originalPreview, setOriginalPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    setOriginalPreview(URL.createObjectURL(file));
    processImage(file);
  };

  const processImage = async (file) => {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const data = await detectProducts(file);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Detection pipeline failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const maxGroupCount = result?.brand_summary
    ? Math.max(...Object.values(result.brand_summary))
    : 1;

  return (
    <div className="services-root">
      <div className="services-topbar">
        <button className="topbar-back" onClick={onBack}>← Back</button>
        <span className="topbar-brand">Drishti · दृष्टि</span>
        <div className="topbar-status">
          <span className="status-dot" />
          API Live
        </div>
      </div>

      <div className="services-main">
        <div className="services-header">
          <h2>Shelf Intelligence Analyzer</h2>
          <p>Upload a retail shelf image to detect and cluster products by brand instantly.</p>
        </div>

        {error && (
          <div className="error-toast">
            <span>⚠️ {error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1.1rem' }}>×</button>
          </div>
        )}

        <div className="panel-wrapper">
          <div
            className={`upload-area ${dragging ? 'drag-over' : ''}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <div className="upload-icon">🛒</div>
            <div className="upload-title">Drop a shelf image here</div>
            <div className="upload-sub">or click to browse · JPG, PNG, AVIF, WEBP</div>
            {originalPreview && (
              <img
                src={originalPreview}
                alt="preview"
                style={{ maxHeight: 160, maxWidth: '100%', borderRadius: 10, marginTop: 8, objectFit: 'contain' }}
              />
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <button
            className="detect-btn"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
          >
            {loading ? 'Analyzing…' : '🔍 Detect Products'}
          </button>
        </div>

        {loading && (
          <div className="loading-overlay">
            <div className="loading-items-row">
              {LOADING_ITEMS.map((e, i) => (
                <span key={i} className="loading-item">{e}</span>
              ))}
            </div>
            <div className="loading-spinner" />
            <span style={{ fontSize: '0.9rem' }}>Running detection pipeline…</span>
          </div>
        )}

        {result && !loading && (
          <div className="results-section">
            <div className="result-images">
              <div className="result-image-card">
                <div className="result-image-label">📷 Original</div>
                {originalPreview && <img src={originalPreview} alt="original" />}
              </div>
              <div className="result-image-card">
                <div className="result-image-label">🎯 Detected Groups</div>
                {result.visualized_image_url && (
                  <img src={result.visualized_image_url} alt="detected" />
                )}
              </div>
            </div>

            <div className="result-stats-bar">
              <div className="rstat">
                <span className="rstat-val">{result.num_detections ?? 0}</span>
                <span className="rstat-label">Products Detected</span>
              </div>
              <div className="rstat">
                <span className="rstat-val">{Object.keys(result.brand_summary ?? {}).length}</span>
                <span className="rstat-label">Brand Groups</span>
              </div>
              <div className="rstat">
                <span className="rstat-val">{result.processing_time_ms ?? '—'}ms</span>
                <span className="rstat-label">Processing Time</span>
              </div>
              <div className="rstat">
                <span className="rstat-val" style={{ color: '#34d399' }}>✓</span>
                <span className="rstat-label">Status</span>
              </div>
            </div>

            {result.brand_summary && Object.keys(result.brand_summary).length > 0 && (
              <div className="brand-summary">
                <h3>Brand Group Distribution</h3>
                {Object.entries(result.brand_summary).map(([group, count], i) => (
                  <div key={group} className="brand-bar-row">
                    <span className="brand-bar-label">{group.replace('_', ' ')}</span>
                    <div className="brand-bar-track">
                      <div
                        className="brand-bar-fill"
                        style={{
                          width: `${(count / maxGroupCount) * 100}%`,
                          background: `linear-gradient(90deg, ${GROUP_COLORS[i % GROUP_COLORS.length]}, ${GROUP_COLORS[(i + 1) % GROUP_COLORS.length]})`
                        }}
                      />
                    </div>
                    <span className="brand-bar-count">{count}</span>
                  </div>
                ))}
              </div>
            )}

            {Array.isArray(result.detections) && result.detections.length > 0 && (
              <div style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', borderRadius: 16, overflow: 'hidden' }}>
                <div className="result-image-label" style={{ padding: '0.75rem 1rem' }}>Detection Records</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="detection-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Bounding Box</th>
                        <th>Confidence</th>
                        <th>Group</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.detections.slice(0, 15).map((det, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            [{det.bbox?.join(', ')}]
                          </td>
                          <td>{(det.confidence * 100).toFixed(1)}%</td>
                          <td>
                            <span className="group-pill" style={{ background: `${GROUP_COLORS[det.group_id % GROUP_COLORS.length]}22`, color: GROUP_COLORS[det.group_id % GROUP_COLORS.length] }}>
                              Group {det.group_id}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ServicesPage;
