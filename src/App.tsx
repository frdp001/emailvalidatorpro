import React, { useState, useCallback } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Search, 
  Upload, 
  Mail, 
  ShieldCheck, 
  Globe, 
  FileText,
  Loader2,
  Trash2,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

interface ValidationResult {
  email: string;
  status: 'valid' | 'invalid' | 'risky';
  reason: string;
  details: {
    syntax: boolean;
    dns: boolean;
    disposable: boolean;
    role: boolean;
  };
}

export default function App() {
  const [singleEmail, setSingleEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [bulkEmails, setBulkEmails] = useState<string[]>([]);
  const [bulkResults, setBulkResults] = useState<ValidationResult[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');

  const validateSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleEmail) return;
    
    setLoading(true);
    try {
      const res = await fetch('/api/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: singleEmail }),
      });
      const data = await res.json();
      setResult(data);
    } catch (error) {
      console.error('Validation failed', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const emails = text.split(/[\n,]+/).map(e => e.trim()).filter(e => e.includes('@'));
      setBulkEmails(emails);
    };
    reader.readAsText(file);
  };

  const validateBulk = async () => {
    if (bulkEmails.length === 0) return;
    
    setBulkLoading(true);
    setBulkProgress(0);
    setBulkResults([]);

    const CHUNK_SIZE = 100;
    const chunks = [];
    for (let i = 0; i < bulkEmails.length; i += CHUNK_SIZE) {
      chunks.push(bulkEmails.slice(i, i + CHUNK_SIZE));
    }

    const allResults: ValidationResult[] = [];
    
    try {
      for (let i = 0; i < chunks.length; i++) {
        const res = await fetch('/api/validate-bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emails: chunks[i] }),
        });
        const data = await res.json();
        allResults.push(...data.results);
        setBulkProgress(Math.round(((i + 1) / chunks.length) * 100));
        // Update results incrementally for better UX
        setBulkResults([...allResults]);
      }
    } catch (error) {
      console.error('Bulk validation failed', error);
    } finally {
      setBulkLoading(false);
    }
  };

  const downloadResults = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Email,Status,Reason\n"
      + bulkResults.map(r => `${r.email},${r.status},${r.reason}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "validation_results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <ShieldCheck size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800">EmailValidator<span className="text-blue-600">Pro</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-500">
            <span className="text-blue-600">Validator</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-400 italic">Free Unlimited Bulk Tool</span>
          </nav>
          <div className="flex items-center gap-4">
            <a href="https://github.com" target="_blank" className="text-slate-400 hover:text-slate-600 transition-colors">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight"
          >
            Validate <span className="text-blue-600">5,000+ Emails</span> at once.
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-slate-500 max-w-2xl mx-auto"
          >
            High-performance validation engine. Remove bounces, invalid syntaxes, and risky domains instantly.
          </motion.p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-slate-200/50 p-1 rounded-full flex gap-1">
            <button 
              onClick={() => setActiveTab('single')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-medium transition-all",
                activeTab === 'single' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              Single Validation
            </button>
            <button 
              onClick={() => setActiveTab('bulk')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-medium transition-all",
                activeTab === 'bulk' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              Bulk Validation (5,000+)
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-3xl mx-auto">
          {activeTab === 'single' ? (
            <motion.div 
              key="single"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8"
            >
              <form onSubmit={validateSingle} className="relative mb-8">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                  <Mail size={20} />
                </div>
                <input 
                  type="email" 
                  value={singleEmail}
                  onChange={(e) => setSingleEmail(e.target.value)}
                  placeholder="Enter email address to verify..."
                  className="w-full pl-12 pr-32 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-lg"
                />
                <button 
                  disabled={loading}
                  className="absolute right-2 top-2 bottom-2 bg-blue-600 text-white px-6 rounded-xl font-semibold hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
                  Verify
                </button>
              </form>

              <AnimatePresence mode="wait">
                {result && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="space-y-6"
                  >
                    <div className={cn(
                      "p-6 rounded-2xl flex items-center justify-between",
                      result.status === 'valid' ? "bg-emerald-50 border border-emerald-100" : 
                      result.status === 'risky' ? "bg-amber-50 border border-amber-100" : 
                      "bg-rose-50 border border-rose-100"
                    )}>
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center",
                          result.status === 'valid' ? "bg-emerald-100 text-emerald-600" : 
                          result.status === 'risky' ? "bg-amber-100 text-amber-600" : 
                          "bg-rose-100 text-rose-600"
                        )}>
                          {result.status === 'valid' ? <CheckCircle2 size={28} /> : 
                           result.status === 'risky' ? <AlertCircle size={28} /> : 
                           <XCircle size={28} />}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg capitalize">{result.status} Email</h3>
                          <p className="text-sm text-slate-500">{result.reason || "Everything looks good!"}</p>
                        </div>
                      </div>
                      <div className="text-right hidden sm:block">
                        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Score</span>
                        <div className="text-2xl font-black text-slate-800">
                          {result.status === 'valid' ? '10/10' : result.status === 'risky' ? '5/10' : '0/10'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <CheckItem label="Syntax Check" passed={result.details.syntax} icon={<FileText size={16} />} />
                      <CheckItem label="DNS / MX Records" passed={result.details.dns} icon={<Globe size={16} />} />
                      <CheckItem label="Disposable Check" passed={!result.details.disposable} icon={<ShieldCheck size={16} />} />
                      <CheckItem label="Role-based Check" passed={!result.details.role} icon={<Mail size={16} />} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div 
              key="bulk"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8"
            >
              {bulkEmails.length === 0 ? (
                <div className="border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <Upload size={32} />
                  </div>
                  <h3 className="text-lg font-bold mb-2">Upload your list</h3>
                  <p className="text-slate-500 mb-6 text-sm">Drag and drop your .csv or .txt file here (Up to 5,000 emails).</p>
                  <label className="bg-slate-900 text-white px-8 py-3 rounded-full font-semibold hover:bg-slate-800 transition-all cursor-pointer inline-block">
                    Choose File
                    <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div>
                      <span className="text-sm font-medium text-slate-500">Ready to process</span>
                      <div className="text-xl font-bold">{bulkEmails.length} Emails</div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => { setBulkEmails([]); setBulkResults([]); }}
                        className="p-2 text-slate-400 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 size={20} />
                      </button>
                      <button 
                        onClick={validateBulk}
                        disabled={bulkLoading}
                        className="bg-blue-600 text-white px-6 py-2 rounded-xl font-semibold hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2"
                      >
                        {bulkLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                        {bulkLoading ? `Validating (${bulkProgress}%)` : 'Start Validation'}
                      </button>
                    </div>
                  </div>

                  {bulkLoading && (
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${bulkProgress}%` }}
                        className="bg-blue-600 h-full transition-all duration-300"
                      />
                    </div>
                  )}

                  {bulkResults.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-800">Results Summary</h4>
                        <div className="flex gap-3">
                          <button 
                            onClick={() => {
                              const validOnly = bulkResults.filter(r => r.status === 'valid');
                              const csvContent = "data:text/csv;charset=utf-8," 
                                + "Email\n"
                                + validOnly.map(r => r.email).join("\n");
                              const encodedUri = encodeURI(csvContent);
                              const link = document.createElement("a");
                              link.setAttribute("href", encodedUri);
                              link.setAttribute("download", "valid_emails_only.csv");
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }}
                            className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 hover:bg-emerald-700 transition-all"
                          >
                            <Download size={12} />
                            Download Valid Only
                          </button>
                          <button 
                            onClick={downloadResults}
                            className="bg-slate-100 text-slate-600 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 hover:bg-slate-200 transition-all"
                          >
                            <Download size={12} />
                            All Results
                          </button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <StatCard label="Valid" count={bulkResults.filter(r => r.status === 'valid').length} color="emerald" />
                        <StatCard label="Risky" count={bulkResults.filter(r => r.status === 'risky').length} color="amber" />
                        <StatCard label="Invalid" count={bulkResults.filter(r => r.status === 'invalid').length} color="rose" />
                      </div>

                      <div className="max-h-64 overflow-y-auto border border-slate-100 rounded-2xl">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 sticky top-0">
                            <tr>
                              <th className="px-4 py-3 font-bold text-slate-500 uppercase text-[10px] tracking-widest">Email</th>
                              <th className="px-4 py-3 font-bold text-slate-500 uppercase text-[10px] tracking-widest">Status</th>
                              <th className="px-4 py-3 font-bold text-slate-500 uppercase text-[10px] tracking-widest">Reason</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {bulkResults.map((r, i) => (
                              <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 text-slate-700 font-medium">{r.email}</td>
                                <td className="px-4 py-3">
                                  <span className={cn(
                                    "px-2 py-1 rounded-md text-[10px] font-bold uppercase",
                                    r.status === 'valid' ? "bg-emerald-100 text-emerald-700" : 
                                    r.status === 'risky' ? "bg-amber-100 text-amber-700" : 
                                    "bg-rose-100 text-rose-700"
                                  )}>
                                    {r.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-slate-400 text-xs">{r.reason || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-24">
          <FeatureCard 
            icon={<ShieldCheck className="text-blue-600" />}
            title="Anti-Disposable"
            description="We maintain a database of over 20,000 disposable email providers updated daily."
          />
          <FeatureCard 
            icon={<Globe className="text-blue-600" />}
            title="MX Record Check"
            description="Real-time DNS lookups to ensure the domain is configured to receive emails."
          />
          <FeatureCard 
            icon={<CheckCircle2 className="text-blue-600" />}
            title="Syntax Engine"
            description="Advanced regex engine that follows RFC standards for email address validation."
          />
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-12 mt-24">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-900 rounded flex items-center justify-center text-white">
              <ShieldCheck size={14} />
            </div>
            <span className="font-bold text-slate-800">EmailValidator Pro</span>
          </div>
          <div className="flex gap-8 text-sm text-slate-500">
            <a href="#" className="hover:text-slate-800">Privacy Policy</a>
            <a href="#" className="hover:text-slate-800">Terms of Service</a>
            <a href="#" className="hover:text-slate-800">Contact Us</a>
          </div>
          <p className="text-sm text-slate-400">© 2026 EmailValidator Pro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function CheckItem({ label, passed, icon }: { label: string, passed: boolean, icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex items-center gap-3 text-slate-600">
        <div className="text-slate-400">{icon}</div>
        <span className="text-sm font-medium">{label}</span>
      </div>
      {passed ? (
        <CheckCircle2 className="text-emerald-500" size={18} />
      ) : (
        <XCircle className="text-rose-500" size={18} />
      )}
    </div>
  );
}

function StatCard({ label, count, color }: { label: string, count: number, color: 'emerald' | 'amber' | 'rose' }) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
  };

  return (
    <div className={cn("p-4 rounded-2xl border text-center", colors[color])}>
      <div className="text-2xl font-black">{count}</div>
      <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">{label}</div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-lg mb-2">{title}</h3>
      <p className="text-slate-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
}
