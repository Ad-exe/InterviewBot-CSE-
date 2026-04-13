import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Editor from '@monaco-editor/react';
import Sidebar from '../components/Sidebar';
import { codingAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  Code2, Play, RotateCcw, ChevronRight, ChevronLeft,
  CheckCircle, XCircle, Clock, Menu, Terminal, Info
} from 'lucide-react';

const LANGUAGES = [
  { id: 'python', label: 'Python', monacoLang: 'python' },
  { id: 'javascript', label: 'JavaScript', monacoLang: 'javascript' },
];

export default function CodingInterview() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [problems, setProblems] = useState([]);
  const [currentProblemIdx, setCurrentProblemIdx] = useState(0);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    codingAPI.getProblems()
      .then(res => {
        setProblems(res.data.problems);
        const first = res.data.problems[0];
        if (first) setCode(first.starter_code?.python || '');
      })
      .catch(() => toast.error('Could not load problems'))
      .finally(() => setLoading(false));
  }, []);

  const currentProblem = problems[currentProblemIdx];

  const handleProblemChange = (idx) => {
    setCurrentProblemIdx(idx);
    setOutput(null);
    const problem = problems[idx];
    setCode(problem?.starter_code?.[language] || '');
  };

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    setCode(currentProblem?.starter_code?.[lang] || code);
  };

  const handleRunCode = async () => {
    setRunning(true);
    setOutput(null);
    try {
      const res = await codingAPI.run({ code, language, input });
      setOutput(res.data);
    } catch (err) {
      setOutput({
        success: false,
        stdout: '',
        stderr: err.response?.data?.error || 'Execution failed',
        execution_time: 0,
        exit_code: -1,
      });
    } finally {
      setRunning(false);
    }
  };

  const DIFF_COLORS = {
    easy: 'text-emerald-400 bg-emerald-500/10',
    medium: 'text-amber-400 bg-amber-500/10',
    hard: 'text-rose-400 bg-rose-500/10',
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 bg-surface-900/90 backdrop-blur-md border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-400"><Menu size={22} /></button>
            <Code2 size={20} className="text-primary-400" />
            <h1 className="text-white font-bold">Coding Challenge</h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Language selector */}
            <div className="flex gap-1 bg-white/5 p-1 rounded-lg">
              {LANGUAGES.map(l => (
                <button
                  key={l.id}
                  onClick={() => handleLanguageChange(l.id)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    language === l.id ? 'bg-white text-black' : 'text-gray-400 hover:text-black'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              onClick={handleRunCode}
              disabled={running}
              className="btn-primary text-sm py-2 flex items-center gap-2"
            >
              {running ? <div className="spinner w-4 h-4" /> : <><Play size={14} /> Run Code</>}
            </button>
          </div>
        </header>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="spinner w-12 h-12" />
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
            {/* Left: Problem panel */}
            <div className="flex flex-col border-r border-white/5 overflow-hidden">
              {/* Problem list tabs */}
              <div className="flex overflow-x-auto gap-1 p-2 border-b border-white/5 shrink-0 custom-scroll">
                {problems.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => handleProblemChange(i)}
                    className={`shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                      i === currentProblemIdx
                        ? 'bg-primary-600/30 text-primary-400 border border-primary-500/30'
                        : 'text-black hover:bg-white/10'
                    }`}
                  >
                    {i + 1}. {p.title}
                  </button>
                ))}
              </div>

              {/* Problem description */}
              <div className="flex-1 overflow-y-auto p-6 custom-scroll space-y-4">
                {currentProblem && (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold text-black">{currentProblem.title}</h2>
                      <span className={`tag px-3 py-1 rounded-full text-xs font-semibold ${DIFF_COLORS[currentProblem.difficulty]}`}>
                        {currentProblem.difficulty}
                      </span>
                    </div>

                    <p className="text-black leading-relaxed">{currentProblem.description}</p>

                    {currentProblem.examples?.length > 0 && (
                      <div>
                        <h3 className="text-black font-semibold mb-3">Examples</h3>
                        <div className="space-y-3">
                          {currentProblem.examples.map((ex, i) => (
                            <div key={i} className="p-4 bg-surface-700 rounded-xl border border-white/5 font-mono text-sm">
                              <p className="text-black mb-1">Input: <span className="text-black">{ex.input}</span></p>
                              <p className="text-black">Output: <span className="text-emerald-300">{ex.output}</span></p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Custom input */}
                    <div>
                      <label className="block text-sm font-medium text-black mb-2">
                        Custom Input (stdin)
                      </label>
                      <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="Enter test input..."
                        rows={3}
                        className="input-field font-mono text-sm resize-none placeholder:text-gray-500"
                      />
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => handleProblemChange(Math.max(0, currentProblemIdx - 1))}
                        disabled={currentProblemIdx === 0}
                        className="btn-secondary text-sm py-2 flex items-center gap-1 disabled:opacity-30"
                      >
                        <ChevronLeft size={14} /> Previous
                      </button>
                      <button
                        onClick={() => handleProblemChange(Math.min(problems.length - 1, currentProblemIdx + 1))}
                        disabled={currentProblemIdx === problems.length - 1}
                        className="btn-secondary text-sm py-2 flex items-center gap-1 disabled:opacity-30"
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Right: Editor + Output */}
            <div className="flex flex-col overflow-hidden">
              {/* Monaco Editor */}
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language={LANGUAGES.find(l => l.id === language)?.monacoLang || 'python'}
                  value={code}
                  onChange={val => setCode(val || '')}
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    fontFamily: 'JetBrains Mono, Fira Code, monospace',
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: 'on',
                    renderWhitespace: 'boundary',
                    cursorBlinking: 'smooth',
                    smoothScrolling: true,
                    padding: { top: 16, bottom: 16 },
                    bracketPairColorization: { enabled: true },
                  }}
                />
              </div>

              {/* Output panel */}
              <div className="shrink-0 border-t border-white/5 bg-surface-800" style={{ minHeight: 160, maxHeight: 280 }}>
                <div className="flex items-center justify-between px-4 py-2 border-b border-white/5">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Terminal size={14} className="text-primary-400" />
                    <span className="text-black">Output</span>
                  </div>
                  {output && (
                    <div className={`flex items-center gap-1.5 text-xs font-medium ${output.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {output.success ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      {output.success ? 'Success' : 'Error'}
                      <span className="text-gray-500 ml-1">
                        <Clock size={11} className="inline" /> {output.execution_time}s
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4 overflow-y-auto custom-scroll h-full font-mono text-sm">
                  {running ? (
                    <div className="flex items-center gap-2 text-black">
                      <div className="spinner w-4 h-4" /> Running...
                    </div>
                  ) : output ? (
                    <>
                      {output.stdout && (
                        <pre className="text-emerald-300 whitespace-pre-wrap">{output.stdout}</pre>
                      )}
                      {output.stderr && (
                        <pre className="text-rose-400 whitespace-pre-wrap">{output.stderr}</pre>
                      )}
                      {!output.stdout && !output.stderr && (
                        <p className="text-black">(No output)</p>
                      )}
                    </>
                  ) : (
                    <p className="text-black">Click "Run Code" to execute your solution...</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
