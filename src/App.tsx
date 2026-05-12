import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI } from "@google/genai";
import { 
  Upload,
  FileText, 
  Briefcase, 
  Search, 
  ChevronRight, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  Sparkles,
  BarChart3,
  Target,
  Trophy,
  Lightbulb
} from "lucide-react";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface AnalysisResult {
  matchScore: number;
  experienceScore: number;
  keywordScore: number;
  categories: { name: string; score: number }[];
  presentSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  improvements: string[];
  verdict: string;
}

const getScoreColor = (score: number) => {
  if (score >= 75) return "text-emerald-400";
  if (score >= 50) return "text-amber-400";
  return "text-red-400";
};

const getScoreBgColor = (score: number) => {
  if (score >= 75) return "bg-emerald-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
};

const SkillPill = ({ text, type }: { text: string; type: "present" | "missing" | "partial" }) => {
  const styles = {
    present: "bg-emerald-950/40 text-emerald-300 border-emerald-500/20",
    missing: "bg-red-950/40 text-red-300 border-red-500/20",
    partial: "bg-amber-950/40 text-amber-300 border-amber-500/20",
  };
  
  return (
    <motion.span 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`px-3 py-1.5 rounded text-[10px] uppercase font-medium border ${styles[type]}`}
    >
      {text}
    </motion.span>
  );
};

const arrayBufferToBase64 = (buffer: ArrayBuffer) => {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
};

export default function App() {
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      return;
    }

    setParsing(true);
    setError(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const base64Data = arrayBufferToBase64(arrayBuffer);

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: "application/pdf"
            }
          },
          "Extract all the text from this resume. Output only the extracted text, preserved in its original order. Do not include any analysis or extra commentary."
        ]
      });

      const extractedText = response.text;
      if (!extractedText) throw new Error("Could not extract text from PDF.");
      
      setResume(extractedText);
    } catch (err: any) {
      console.error("PDF Parse Error:", err);
      setError(`Failed to extract text from PDF: ${err.message || "Unknown error"}. Please try pasting your resume text manually.`);
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    if (!resume.trim() || !jobDescription.trim()) {
      setError("Please provide both your resume and the job description.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const prompt = `You are an expert HR and recruitment AI. Analyze the following resume against the job description.

RESUME:
${resume}

JOB DESCRIPTION:
${jobDescription}

Respond ONLY in a structured JSON format.

JSON STRUCTURE:
{
  "matchScore": 0-100,
  "experienceScore": 0-100,
  "keywordScore": 0-100,
  "categories": [
    { "name": "Technical Skills", "score": 0-100 },
    { "name": "Experience Level", "score": 0-100 },
    { "name": "Education", "score": 0-100 },
    { "name": "Soft Skills", "score": 0-100 },
    { "name": "Domain Knowledge", "score": 0-100 }
  ],
  "presentSkills": ["up to 8 matching skills"],
  "missingSkills": ["up to 8 critical missing skills"],
  "partialSkills": ["up to 5 partial matches"],
  "improvements": ["5 specific actionable suggestions"],
  "verdict": "one sentence overall assessment"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        },
      });

      const text = response.text;
      if (!text) throw new Error("No response from AI.");

      const cleanedText = text.replace(/```json\n?/, "").replace(/```\n?/, "").trim();
      const data = JSON.parse(cleanedText);
      setResult(data);
    } catch (err: any) {
      console.error("Analysis Error:", err);
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text p-6 md:p-8 selection:bg-emerald-500/30 transition-colors duration-200">
      <div className="max-w-[1200px] mx-auto space-y-10">
        
        {/* Header */}
        <header className="flex justify-between items-center border-b border-white/10 pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Smart Resume <span className="text-emerald-400">Analyzer</span>
            </h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">
              Powered by Google Gemini
            </p>
          </div>
          <div className="flex gap-3 items-center">
            <div className="hidden sm:flex h-8 px-3 items-center bg-white/5 border border-white/10 rounded text-[10px] text-white/40 uppercase font-bold tracking-widest">
              Live Analysis System
            </div>
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </header>

        {/* Input Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center px-1">
              <label className="text-[10px] uppercase tracking-wider text-white/40 font-bold">
                Candidate Resume
              </label>
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={parsing}
                className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold hover:text-emerald-300 transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                {parsing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                {parsing ? 'Parsing...' : 'Upload PDF'}
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept=".pdf" 
                className="hidden" 
              />
            </div>
            <textarea
              className="w-full h-56 p-4 bg-[#151515] border border-white/10 rounded-lg text-xs leading-relaxed text-white/70 italic focus:border-emerald-500/50 outline-none transition-colors resize-none"
              placeholder="Paste your resume text here..."
              value={resume}
              onChange={(e) => setResume(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[10px] uppercase tracking-wider text-white/40 font-bold ml-1">
              Job Description
            </label>
            <textarea
              className="w-full h-56 p-4 bg-[#151515] border border-white/10 rounded-lg text-xs leading-relaxed text-white/70 italic focus:border-emerald-500/50 outline-none transition-colors resize-none"
              placeholder="Paste the target job description here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={handleAnalyze}
            disabled={loading}
            className="group relative px-10 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-sm font-bold shadow-lg shadow-emerald-900/20 border border-emerald-400/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span>ANALYZE MATCH</span>
                <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
              </div>
            )}
          </motion.button>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-red-500 bg-red-50 dark:bg-red-950/20 px-4 py-2 rounded-lg border border-red-100 dark:border-red-900/30"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-medium">{error}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Results Section */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-12 gap-8 pb-12"
            >
              {/* Left Column: Metrics & Categories */}
              <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
                {/* Metric Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <MetricCardSmall title="Overall" score={result.matchScore} isPrimary />
                  <MetricCardSmall title="Exp Fit" score={result.experienceScore} />
                  <MetricCardSmall title="Keywords" score={result.keywordScore} />
                </div>

                {/* Category Breakdown */}
                <div className="bg-[#111111] p-6 rounded-xl border border-white/5 space-y-6 flex-1">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/50">Category Scores</h3>
                  <div className="space-y-5">
                    {result.categories.map((cat, i) => (
                      <div key={i} className="space-y-1.5">
                        <div className="flex justify-between text-[10px] uppercase font-bold tracking-tight">
                          <span className="text-white/80">{cat.name}</span>
                          <span className={getScoreColor(cat.score)}>{cat.score}%</span>
                        </div>
                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${cat.score}%` }}
                            transition={{ duration: 1, ease: "easeOut", delay: i * 0.1 }}
                            className={`h-full ${getScoreBgColor(cat.score)} rounded-full`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Skills & Improvements */}
              <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
                <div className="bg-[#111111] p-6 rounded-xl border border-white/5 flex-1 flex flex-col h-full">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/50 mb-6">Skill Gap Analysis</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div className="space-y-4">
                      <span className="text-[10px] text-emerald-400 uppercase font-bold tracking-tighter italic">Present & Matched</span>
                      <div className="flex flex-wrap gap-2">
                        {result.presentSkills.map((s, i) => <SkillPill key={i} text={s} type="present" />)}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <span className="text-[10px] text-amber-400 uppercase font-bold tracking-tighter italic">Partial Matches</span>
                      <div className="flex flex-wrap gap-2">
                        {result.partialSkills.map((s, i) => <SkillPill key={i} text={s} type="partial" />)}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <span className="text-[10px] text-red-400 uppercase font-bold tracking-tighter italic">Critical Gaps</span>
                      <div className="flex flex-wrap gap-2">
                        {result.missingSkills.map((s, i) => <SkillPill key={i} text={s} type="missing" />)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-10 pt-8 border-t border-white/5 space-y-5">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/50">Actionable Improvements</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                      {result.improvements.map((imp, i) => (
                        <div key={i} className="flex gap-4 items-start text-xs text-white/70">
                          <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-emerald-500/10 text-emerald-500 rounded font-bold text-[10px]">
                            0{i + 1}
                          </span>
                          <p className="leading-relaxed">{imp}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-5">
                  <p className="text-xs text-emerald-200 leading-relaxed flex items-start gap-3">
                    <span className="font-black uppercase tracking-widest text-[9px] px-1.5 py-0.5 bg-emerald-500 text-black rounded mt-0.5">Verdict</span>
                    <span>{result.verdict}</span>
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function MetricCardSmall({ title, score, isPrimary }: { title: string; score: number; isPrimary?: boolean }) {
  const borderClass = isPrimary ? "border-emerald-500/30 ring-1 ring-emerald-500/20" : "border-white/10";
  const scoreClass = isPrimary ? "text-emerald-400" : getScoreColor(score);
  
  return (
    <div className={`bg-[#1a1a1a] p-4 rounded-xl border ${borderClass} text-center space-y-2`}>
      <p className="text-[9px] text-white/40 uppercase tracking-widest font-bold">{title}</p>
      <p className={`text-2xl font-black ${scoreClass}`}>{score}%</p>
    </div>
  );
}
