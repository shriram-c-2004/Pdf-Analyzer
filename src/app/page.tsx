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
  RefreshCw,
  Info,
  Check,
  Copy,
  Download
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
  { text: "Establishing secure link with PDF source...", progress: 12 },
  { text: "Ingesting document byte stream...", progress: 38 },
  { text: "Scanning document architecture & context...", progress: 62 },
  { text: "Querying Gemini 2.5 Flash cognitive layer...", progress: 85 },
  { text: "Structuring verified insights JSON schema...", progress: 96 }
];

export default function Home() {
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStepText, setCurrentStepText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [downloading, setDownloading] = useState(false);
  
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
    setCopiedSummary(false);
    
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
    setCopiedSummary(false);
  };

  const copyToClipboard = async () => {
    if (!result) return;
    try {
      const textToCopy = `Document Title: ${result.title}\nAuthors/Publisher: ${result.authors}\nDocument Type: ${result.documentType}\n\nExecutive Summary:\n${result.summary}\n\nKey Takeaway:\n${result.keyTakeaway}`;
      await navigator.clipboard.writeText(textToCopy);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const downloadReport = () => {
    if (!result) return;
    setDownloading(true);
    try {
      const text = `==================================================
DOCUMIND AI INTEL REPORT: ${result.title.toUpperCase()}
==================================================
DOCUMENT PROFILE:
- Classification: ${result.documentType}
- Publisher/Authors: ${result.authors}
- Analysis Engine: Gemini 2.5 Flash
- Status: Verified

EXECUTIVE SUMMARY:
${result.summary}

KEY TAKEAWAY:
${result.keyTakeaway}

Generated on: ${new Date().toLocaleString()}
Source URL: ${pdfUrl || "Quick Sample Selection"}
==================================================`;

      const element = document.createElement("a");
      const file = new Blob([text], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = `DocuMind-Report-${result.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    } catch (err) {
      console.error("Failed to download report:", err);
    } finally {
      setTimeout(() => setDownloading(false), 1000);
    }
  };



  return (
    <>
      {/* Moving Plasma Ambient Background Canvas */}
      <div className="plasma-background">
        <div className="plasma-grid"></div>
        <div className="plasma-blob blob-cyan"></div>
        <div className="plasma-blob blob-indigo"></div>
        <div className="plasma-blob blob-pink"></div>
      </div>

      <div className="app-container">
        {/* Header */}
        <header className="app-header">
          <div className="logo-container">
            <Sparkles className="logo-icon" size={18} />
            <span className="logo-text">Cognitive Document Intelligence</span>
          </div>
          <h1 className="title-glow">DocuMind AI</h1>
          <p className="subtitle">
            Extract instant structural summaries, metadata, and core takeaways 
            from public PDF documents using advanced generative reasoning.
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
                  placeholder="Paste public PDF URL (e.g. https://domain.com/report.pdf)"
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
                    Analyzing Neural Nodes...
                  </>
                ) : (
                  <>
                    Synthesize PDF
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </form>

        </section>

        {/* Dynamic states rendering */}
        {loading && (
          <section className="glass-card loading-container scanline-card">
            <div className="hud-loader">
              <div className="hud-scanner">
                <div className="hud-ring-outer"></div>
                <div className="hud-ring-middle"></div>
                <div className="hud-ring-inner"></div>
                <div className="hud-center-node">
                  <FileText className="hud-icon" size={24} />
                </div>
              </div>
              
              <div className="loading-steps">
                <div className="loading-title">Synthesizing Document</div>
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
            </div>
          </section>
        )}

        {error && (
          <section className="glass-card error-card">
            <div className="error-icon-wrapper">
              <AlertCircle size={24} />
            </div>
            <div className="error-details">
              <div className="error-title">Analysis Interrupted</div>
              <div className="error-desc">{error}</div>
            </div>
          </section>
        )}

        {/* Results View */}
        {result && !loading && (
          <section ref={resultsRef} className="results-section">
            {/* Bento-style Outer Card Wrapper */}
            <div className="glass-card">
              {/* Document Header Row */}
              <div className="results-header-row">
                <div className="document-meta">
                  <span className="doc-type-badge">{result.documentType}</span>
                  <h2 className="doc-title">{result.title}</h2>
                  <div className="doc-authors">
                    <Users size={18} className="doc-authors-icon" />
                    <span>{result.authors}</span>
                  </div>
                </div>
                {pdfUrl && (
                  <a 
                    href={pdfUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="view-source-btn"
                  >
                    <span>View PDF</span>
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>

              {/* Analysis Results Display */}
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", marginTop: "2rem" }}>
                {/* Executive Summary */}
                <div className="bento-card">
                  <div className="card-title-row">
                    <div className="card-icon-container">
                      <BookOpen size={18} />
                    </div>
                    <h3 className="grid-card-heading">Executive Summary</h3>
                  </div>
                  <p className="grid-card-text">{result.summary}</p>
                </div>

                {/* Key Takeaway */}
                <div className="bento-card takeaway-card">
                  <div className="card-title-row">
                    <div className="card-icon-container card-icon-pink">
                      <Sparkles size={18} />
                    </div>
                    <h3 className="grid-card-heading" style={{ color: "var(--color-pink)" }}>Key Takeaway</h3>
                  </div>
                  <p className="grid-card-text">{result.keyTakeaway}</p>
                </div>
              </div>

              {/* Bento Dashboard Footer Action Buttons */}
              <div className="results-actions-footer">
                <button 
                  className="btn-secondary"
                  onClick={copyToClipboard}
                  title="Copy formatted summary report to clipboard"
                >
                  {copiedSummary ? (
                    <>
                      <Check size={16} style={{ color: "var(--color-success)" }} />
                      Copied Report!
                    </>
                  ) : (
                    <>
                      <Copy size={16} />
                      Copy Report
                    </>
                  )}
                </button>

                <button 
                  className="btn-accent"
                  onClick={downloadReport}
                  disabled={downloading}
                  title="Download formatted text report"
                >
                  <Download size={16} />
                  {downloading ? "Formatting..." : "Download Report"}
                </button>

                <button 
                  className="btn-secondary"
                  onClick={resetForm}
                  style={{ marginLeft: "auto" }}
                >
                  <RefreshCw size={14} />
                  Analyze Another
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Info Notice when empty */}
        {!loading && !result && !error && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            background: "rgba(255, 255, 255, 0.01)",
            border: "1px solid rgba(255, 255, 255, 0.03)",
            padding: "1.25rem 1.75rem",
            borderRadius: "1.25rem",
            color: "var(--text-secondary)",
            fontSize: "0.9rem",
            lineHeight: "1.6",
            animation: "fadeIn 1.2s ease-out 0.3s both"
          }}>
            <Info size={20} style={{ color: "var(--color-cyan)", flexShrink: 0 }} />
            <span>
              <strong>Note:</strong> PDF parsing is handled completely server-side. The system fetches and streams the document safely, processes it with Gemini 2.5 Flash, and returns structured data. For optimal results, ensure the PDF URL is public and not protected by firewalls.
            </span>
          </div>
        )}

        {/* Footer */}
        <footer className="app-footer">
          <div>DocuMind AI &copy; {new Date().getFullYear()}</div>
        </footer>
      </div>
    </>
  );
}
