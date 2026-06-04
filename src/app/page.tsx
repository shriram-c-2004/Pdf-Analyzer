"use client";

import { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Link2, 
  Sparkles, 
  BookOpen, 
  Users, 
  AlertCircle, 
  ArrowRight, 
  ExternalLink, 
  CheckCircle,
  RefreshCw,
  Info
} from "lucide-react";

interface AnalysisResult {
  documentType: string;
  title: string;
  authors: string;
  summary: string;
  keyTakeaway: string;
}

interface LoadingStep {
  text: string;
  progress: number;
}

const LOADING_STEPS: LoadingStep[] = [
  { text: "Establishing connection with PDF source...", progress: 12 },
  { text: "Downloading document bytes stream...", progress: 38 },
  { text: "Processing document pages & structural context...", progress: 62 },
  { text: "Consulting Gemini 1.5 Flash AI model...", progress: 85 },
  { text: "Formatting response JSON schema...", progress: 96 }
];

export default function Home() {
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStepText, setCurrentStepText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const loadingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  // Quick test sample URLs
  const sampleUrls = [
    { name: "Attention Is All You Need (Transformer Paper)", url: "https://arxiv.org/pdf/1706.03762" },
    { name: "Simple Sample PDF", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
  ];

  // Scroll to results when they load
  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  const startLoadingAnimation = () => {
    setProgress(0);
    setCurrentStepText(LOADING_STEPS[0].text);
    
    let stepIndex = 0;
    let currentProgress = 0;

    if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);

    loadingIntervalRef.current = setInterval(() => {
      currentProgress += 1;
      
      // Map progress to steps
      const matchingStep = LOADING_STEPS.find(step => currentProgress <= step.progress);
      if (matchingStep) {
        setCurrentStepText(matchingStep.text);
      }

      // Cap automatic progress at 96% until response arrives
      if (currentProgress >= 96) {
        setProgress(96);
      } else {
        setProgress(currentProgress);
      }
    }, 180); // Fills to 96% in ~17 seconds
  };

  const handleAnalyze = async (e?: React.FormEvent, overrideUrl?: string) => {
    if (e) e.preventDefault();
    
    const targetUrl = (overrideUrl || pdfUrl).trim();
    if (!targetUrl) {
      setError("Please paste or click a valid PDF URL.");
      return;
    }

    // Reset previous states
    setLoading(true);
    setError(null);
    setResult(null);
    
    // Start progress simulation
    startLoadingAnimation();

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pdfUrl: targetUrl }),
      });

      const data = await response.json();

      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! Status: ${response.status}`);
      }

      // Set progress to 100% on success
      setProgress(100);
      setCurrentStepText("Analysis Complete!");
      
      // Brief delay so user sees 100% completion before revealing the result card
      setTimeout(() => {
        setResult(data);
        setLoading(false);
      }, 600);

    } catch (err: any) {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }
      
      console.error(err);
      setError(err.message || "An unexpected error occurred while analyzing the document.");
      setLoading(false);
    }
  };

  const handleSampleClick = (url: string) => {
    setPdfUrl(url);
    handleAnalyze(undefined, url);
  };

  const resetForm = () => {
    setPdfUrl("");
    setResult(null);
    setError(null);
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-container">
          <Sparkles className="logo-icon" size={16} />
          <span className="logo-text">AI Document Intelligence</span>
        </div>
        <h1 className="title-glow">DocuMind AI</h1>
        <p className="subtitle">
          Extract instant structured summaries, authorship metadata, and core takeaways 
          from any public PDF document in seconds.
        </p>
      </header>

      {/* Input panel */}
      <section className="glass-card input-section">
        <form onSubmit={handleAnalyze}>
          <div className="input-group">
            <div className="url-input-wrapper">
              <Link2 className="input-icon" size={20} />
              <input
                id="pdf-url-input"
                type="url"
                className="url-input"
                placeholder="Paste publicly accessible PDF URL (e.g. https://example.com/document.pdf)"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
                disabled={loading}
                required
              />
            </div>
            <button 
              id="analyze-submit-btn"
              type="submit" 
              className="btn-primary" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <RefreshCw className="spinner-icon-center" style={{ animation: "spin 1.5s linear infinite" }} size={18} />
                  Analyzing...
                </>
              ) : (
                <>
                  Analyze Document
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Samples Area */}
        <div className="samples-container">
          <span className="samples-label">Quick samples:</span>
          {sampleUrls.map((sample, idx) => (
            <button
              id={`sample-badge-${idx}`}
              key={idx}
              className="sample-badge"
              onClick={() => handleSampleClick(sample.url)}
              disabled={loading}
              title={sample.url}
            >
              <FileText size={14} />
              {idx === 0 ? "Attention Is All You Need (Arxiv)" : "Simple Sample PDF"}
            </button>
          ))}
        </div>
      </section>

      {/* Dynamic states rendering */}
      {loading && (
        <section className="glass-card loading-container">
          <div className="spinner-outer">
            <div className="spinner-ring"></div>
            <div className="spinner-ring-inner"></div>
            <FileText className="spinner-icon-center" size={32} />
          </div>
          
          <div className="loading-steps">
            <div className="loading-title">Analyzing Document</div>
            <div className="loading-progress-bar">
              <div 
                className="loading-progress-fill" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="loading-status-text">
              {currentStepText} ({progress}%)
            </div>
          </div>
        </section>
      )}

      {error && (
        <section className="glass-card error-card">
          <div className="error-icon-wrapper">
            <AlertCircle size={24} />
          </div>
          <div className="error-details">
            <div className="error-title">Analysis Failed</div>
            <div className="error-desc">{error}</div>
          </div>
        </section>
      )}

      {/* Results View */}
      {result && !loading && (
        <section ref={resultsRef} className="glass-card results-section">
          {/* Document Header Row */}
          <div className="results-header-row">
            <div className="document-meta">
              <span className="doc-type-badge">{result.documentType}</span>
              <h2 className="doc-title">{result.title}</h2>
              <div className="doc-authors">
                <Users size={16} className="doc-authors-icon" />
                <span>{result.authors}</span>
              </div>
            </div>
            <a 
              href={pdfUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="view-source-btn"
            >
              <span>View PDF</span>
              <ExternalLink size={14} />
            </a>
          </div>

          {/* Results Grid Details */}
          <div className="results-grid">
            {/* Summary card */}
            <div className="grid-card">
              <div className="card-title-row">
                <div className="card-icon-container">
                  <BookOpen size={18} />
                </div>
                <h3 className="grid-card-heading">Executive Summary</h3>
              </div>
              <p className="grid-card-text">{result.summary}</p>
            </div>

            {/* Key Takeaway card with glowing banner spotlight styling */}
            <div className="grid-card takeaway-card glass-card">
              <div className="card-title-row">
                <div className="card-icon-container">
                  <Sparkles size={18} />
                </div>
                <h3 className="grid-card-heading" style={{ color: "var(--color-secondary)" }}>Key Takeaway</h3>
              </div>
              <p className="grid-card-text">{result.keyTakeaway}</p>
            </div>
          </div>

          {/* Reset Action */}
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem" }}>
            <button 
              className="view-source-btn"
              onClick={resetForm}
              style={{ cursor: "pointer" }}
            >
              <RefreshCw size={14} />
              Clear & Analyze Another
            </button>
          </div>
        </section>
      )}

      {/* Info Notice when empty */}
      {!loading && !result && !error && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          background: "rgba(255, 255, 255, 0.02)",
          border: "1px solid rgba(255, 255, 255, 0.04)",
          padding: "1rem 1.5rem",
          borderRadius: "1rem",
          color: "var(--text-secondary)",
          fontSize: "0.9rem",
          lineHeight: "1.5",
          animation: "fadeIn 1s ease-out 0.2s both"
        }}>
          <Info size={20} style={{ color: "var(--color-secondary)", flexShrink: 0 }} />
          <span>
            <strong>Note:</strong> The PDF analysis is handled entirely server-side. Your Google Gemini API Key is secure and never exposed to the client browser. For best results, use URLs pointing directly to standard PDF documents.
          </span>
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <div>DocuMind AI PDF Analyzer &copy; {new Date().getFullYear()}</div>
        <div>
          Built with Next.js App Router, Google Gemini 1.5 Flash API, and Vanilla CSS.
        </div>
      </footer>
    </div>
  );
}
