
import React, { useState, useRef, useEffect } from 'react';
import { 
  Loader2, 
  CheckCircle2, 
  Sparkles,
  X,
  MonitorPlay,
  ShieldAlert,
  FileText,
  RotateCcw,
  Edit3,
  Send,
  Wand2,
  FileDown,
  Paperclip,
  Info,
  SearchCode,
  AlertTriangle,
  ChevronRight,
  BookOpen,
  Zap,
  Cpu,
  Eye,
  FileCheck,
  ExternalLink,
  Target
} from 'lucide-react';
import { AppStatus, WorksheetConfig, GeneratedOutput, FileData } from './types';
import { generateWorksheetData, verifySourceTopic, refineItem } from './services/geminiService';
import { exportSectionToDocx } from './services/docxExportService';
import LatexRenderer from './components/LatexRenderer';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const App: React.FC = () => {
  const [config, setConfig] = useState<WorksheetConfig>({
    url: '',
    style: 'Standard Academic',
    questionCount: 10,
    criteria: ''
  });
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [result, setResult] = useState<GeneratedOutput | null>(null);
  const [activeTab, setActiveTab] = useState<'synopsis' | 'worksheet' | 'answers' | 'latex'>('synopsis');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lockedTopic, setLockedTopic] = useState<string | null>(null);
  
  const [progress, setProgress] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [aiRefiningId, setAiRefiningId] = useState<number | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: any;
    if (status !== AppStatus.IDLE && status !== AppStatus.SUCCESS && status !== AppStatus.ERROR && status !== AppStatus.FLUSHING) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (status === AppStatus.VALIDATING) return Math.min(prev + 4, 25);
          if (status === AppStatus.ANALYZING) return Math.min(prev + 0.4, 92);
          if (status === AppStatus.DRAWING) return Math.min(prev + 4, 99);
          return prev;
        });
      }, 100);
    } else if (status === AppStatus.SUCCESS) {
      setProgress(100);
    } else if (status === AppStatus.IDLE) {
      setProgress(0);
    }
    return () => clearInterval(interval);
  }, [status]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      alert(`File exceeds 50MB.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setStatus(AppStatus.FLUSHING);
    setUploadProgress(0);
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
    };
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      const fileData: FileData = { base64, mimeType: file.type || 'application/octet-stream', fileName: file.name };
      const blobUrl = URL.createObjectURL(file);
      setFilePreviewUrl(blobUrl);
      setConfig(prev => ({ ...prev, file: fileData, url: '' }));
      setTimeout(() => { setStatus(AppStatus.IDLE); setUploadProgress(0); setShowPreview(true); }, 400);
    };
    reader.onerror = () => { setErrorMessage("Read failure."); setStatus(AppStatus.ERROR); };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!config.url && !config.file) return alert("Source Required.");
    setStatus(AppStatus.VALIDATING);
    setResult(null);
    setErrorMessage(null);
    try {
      const topic = await verifySourceTopic(config);
      setLockedTopic(topic);
      setStatus(AppStatus.ANALYZING);
      const data = await generateWorksheetData(config);
      setStatus(AppStatus.DRAWING);
      await new Promise(r => setTimeout(r, 600));
      setResult(data);
      setStatus(AppStatus.SUCCESS);
      setActiveTab('synopsis');
    } catch (e: any) {
      setErrorMessage(e.message || "Synthesis Error.");
      setStatus(AppStatus.ERROR);
    }
  };

  const clearFile = () => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl(null);
    setConfig({ ...config, file: undefined });
    setShowPreview(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleManualEdit = (id: number, content: string) => {
    if (!result) return;
    const updated = {...result};
    const qIndex = updated.questions.findIndex(q => q.id === id);
    if (qIndex !== -1) updated.questions[qIndex].content = content;
    setResult(updated);
  };

  const handleAiRefine = async (id: number) => {
    if (!result || !aiPrompt.trim()) return;
    setIsAiLoading(true);
    try {
      const qIndex = result.questions.findIndex(q => q.id === id);
      const refined = await refineItem(result.questions[qIndex].content, aiPrompt);
      handleManualEdit(id, refined);
      setAiPrompt('');
      setAiRefiningId(null);
    } catch (e) {
      alert("Refine Error.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleExport = (type: 'synopsis' | 'worksheet' | 'answers') => {
    if (!result) return;
    exportSectionToDocx(type, result);
  };

  const isSynthesizing = status !== AppStatus.IDLE && status !== AppStatus.SUCCESS && status !== AppStatus.ERROR && status !== AppStatus.FLUSHING;

  return (
    <div className="min-h-screen bg-[#f8f9fc] font-inter text-slate-900 selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      
      {isSynthesizing && (
        <div className="fixed top-0 left-0 w-full h-1.5 z-[100] bg-indigo-50">
          <div className="h-full bg-indigo-600 transition-all duration-300 shadow-[0_0_15px_rgba(79,70,229,0.5)]" style={{ width: `${progress}%` }} />
        </div>
      )}

      <nav className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.location.reload()}>
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100 group-hover:scale-105 transition-all">
              <MonitorPlay size={22} />
            </div>
            <span className="text-xl font-black uppercase tracking-tighter italic font-lora text-slate-900">wkMate</span>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-4 py-1.5 rounded-full">
               <Cpu size={14} className="text-indigo-600 animate-pulse" />
               <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Strict Instruction Mode</span>
             </div>
             <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100 shadow-sm">
               <Zap size={14} fill="currentColor" />
               <span>Flash 3.0</span>
             </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid lg:grid-cols-12 gap-10">
          
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-[2.5rem] border border-slate-200/60 p-8 space-y-8 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Knowledge Uplink</h2>
                {config.file && (
                   <span className="flex items-center gap-1.5 text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                     <FileCheck size={10} /> Document Locked
                   </span>
                )}
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 tracking-widest mb-3">Target Vector</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="url" 
                      placeholder={config.file ? "Document Uploaded" : "Public URL (YT, PDF, Web)"} 
                      value={config.url}
                      disabled={!!config.file || isSynthesizing || status === AppStatus.FLUSHING}
                      className={`flex-1 px-5 py-4 rounded-2xl text-sm font-semibold outline-none transition-all ${config.file ? 'bg-indigo-50/50 text-indigo-300 border-transparent cursor-not-allowed shadow-inner' : 'bg-slate-50 border border-slate-200 text-slate-900 focus:border-indigo-400 focus:bg-white shadow-sm'}`}
                      onChange={(e) => setConfig({ ...config, url: e.target.value })}
                    />
                    
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSynthesizing || status === AppStatus.FLUSHING}
                      className={`w-14 h-14 shrink-0 flex items-center justify-center rounded-2xl border-2 border-dashed transition-all ${config.file ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl shadow-indigo-100' : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-indigo-400 hover:text-indigo-600'}`}
                    >
                      {status === AppStatus.FLUSHING ? <Loader2 className="animate-spin" size={24} /> : config.file ? <CheckCircle2 size={24} /> : <Paperclip size={24} />}
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept=".pdf,.txt,.docx,.xlsx,.xls,.pptx,.ppt,video/*,image/*" />
                  </div>

                  {status === AppStatus.FLUSHING && (
                    <div className="mt-4 p-5 bg-indigo-50 border border-indigo-100 rounded-[1.5rem] animate-in slide-in-from-top-2">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Internalizing...</span>
                        <span className="text-[10px] font-black text-indigo-600">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-indigo-200/50 h-2 rounded-full overflow-hidden shadow-inner">
                        <div className="h-full bg-indigo-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  )}

                  {config.file && !isSynthesizing && (
                    <div className="mt-5 space-y-4">
                      <div className="flex items-center justify-between px-5 py-4 bg-indigo-50 border border-indigo-100 rounded-[1.5rem] animate-in slide-in-from-left-4">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-indigo-600 shrink-0 shadow-sm border border-indigo-50"><FileText size={18} /></div>
                          <span className="text-xs font-bold text-indigo-700 truncate">{config.file.fileName}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setShowPreview(!showPreview)} className={`p-2.5 rounded-xl transition-all ${showPreview ? 'bg-indigo-600 text-white' : 'text-indigo-400 hover:text-indigo-600 hover:bg-white'}`} title="Preview">
                            <Eye size={18} />
                          </button>
                          <button onClick={clearFile} className="p-2.5 text-indigo-300 hover:text-red-500 hover:bg-white rounded-xl transition-all">
                            <X size={18} />
                          </button>
                        </div>
                      </div>
                      
                      {showPreview && filePreviewUrl && (
                        <div className="rounded-[2.5rem] overflow-hidden border border-slate-200/60 shadow-2xl h-[450px] animate-in zoom-in-95 bg-white relative">
                          {config.file.mimeType.includes('pdf') ? (
                            <object data={`${filePreviewUrl}#toolbar=0`} type="application/pdf" className="w-full h-full">
                              <div className="flex flex-col items-center justify-center h-full p-12 text-center space-y-6">
                                <ShieldAlert size={40} className="text-red-400" />
                                <p className="text-[11px] text-slate-500 uppercase tracking-widest">Preview Blocked. Source is still accessible for synthesis.</p>
                                <a href={filePreviewUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-xl"><ExternalLink size={16} /> Open Doc</a>
                              </div>
                            </object>
                          ) : config.file.mimeType.includes('image') ? (
                            <div className="w-full h-full bg-slate-50 flex items-center justify-center p-6"><img src={filePreviewUrl} className="max-w-full max-h-full object-contain rounded-2xl shadow-xl" alt="Preview" /></div>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full bg-slate-50 text-slate-400 p-12 text-center"><ShieldAlert size={56} className="mb-6 opacity-10" /><p className="text-[11px] font-black uppercase">No visual preview.</p></div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-3 relative">
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-[10px] font-black uppercase text-indigo-600 tracking-widest flex items-center gap-2">
                       <Target size={12} /> Synthesis Logic
                    </label>
                    <span className="text-[8px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded-full uppercase tracking-widest">Strict Priority</span>
                  </div>
                  <textarea 
                    rows={6} value={config.criteria}
                    disabled={isSynthesizing}
                    className="w-full px-6 py-5 bg-indigo-50/30 border-2 border-indigo-100/50 rounded-[2rem] text-sm font-semibold text-slate-900 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:text-slate-300 resize-none shadow-inner ring-4 ring-indigo-50/20"
                    placeholder="E.g. 'Make all questions Multiple Choice', 'Strictly focus on chapter 4', 'Style: Professional Corporate'"
                    onChange={(e) => setConfig({...config, criteria: e.target.value})}
                  />
                  <p className="text-[9px] font-bold text-slate-400 mt-2 pl-2 italic">The AI Agent will prioritize this field over all default styles.</p>
                </div>

                <div className="space-y-5 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Question Capacity</span>
                    <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3.5 py-1.5 rounded-full border border-indigo-100">{config.questionCount}</span>
                  </div>
                  <input type="range" min="1" max="100" disabled={isSynthesizing} className="w-full accent-indigo-600 bg-slate-100 rounded-full h-2 appearance-none cursor-pointer" value={config.questionCount} onChange={(e) => setConfig({...config, questionCount: parseInt(e.target.value)})} />
                </div>
              </div>

              <button 
                onClick={handleGenerate} 
                disabled={isSynthesizing || status === AppStatus.FLUSHING}
                className="group w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-[0.25em] text-xs flex items-center justify-center gap-4 hover:bg-indigo-600 hover:shadow-2xl active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {isSynthesizing ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} className="group-hover:rotate-12 transition-transform" />} 
                {status === AppStatus.IDLE ? 'Initiate Synthesis' : isSynthesizing ? 'Applying Logic...' : 'Regenerate'}
              </button>
            </div>
            
            <div className="p-8 bg-white border border-slate-200/60 rounded-[3rem] flex items-start gap-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 text-indigo-600"><Cpu size={48} /></div>
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shrink-0 border border-indigo-100 shadow-sm"><Info size={24} /></div>
              <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                Your <strong>Synthesis Logic</strong> is treated as a strict directive. It guides the AI's core reasoning engine.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            {status === AppStatus.ERROR && (
              <div className="mb-12 p-12 bg-red-50 border border-red-100 rounded-[4rem] flex items-center gap-10 animate-in zoom-in-95 shadow-xl shadow-red-200/10">
                <AlertTriangle size={36} className="text-red-600" />
                <div className="flex-1">
                  <p className="text-[10px] font-black uppercase text-red-600 tracking-widest mb-3">Synthesis Terminated</p>
                  <p className="text-lg font-bold text-red-900 leading-tight">{errorMessage}</p>
                </div>
                <button onClick={() => setStatus(AppStatus.IDLE)} className="p-5 bg-white border border-red-100 rounded-2xl hover:bg-red-100 transition-all"><RotateCcw size={28} className="text-red-500" /></button>
              </div>
            )}

            {isSynthesizing ? (
              <div className="h-full min-h-[800px] bg-white rounded-[5rem] border border-slate-200/60 flex flex-col items-center justify-center p-16 text-center shadow-2xl relative overflow-hidden animate-in fade-in duration-700">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/20 via-white to-transparent pointer-events-none" />
                <div className="relative mb-20">
                  <div className="w-40 h-40 bg-indigo-50 rounded-[4rem] flex items-center justify-center relative z-10 border border-indigo-100 shadow-2xl rotate-3"><Loader2 className="animate-spin text-indigo-600" size={80} /></div>
                  <div className="absolute inset-0 bg-indigo-200 rounded-full animate-ping opacity-10 scale-150" />
                </div>
                <h3 className="text-5xl font-black uppercase tracking-tighter mb-6 text-slate-900 italic font-lora">Instruction Synthesis</h3>
                <p className="text-indigo-600 text-[11px] font-black uppercase tracking-[0.6em] mb-16 animate-pulse">{status.replace('_', ' ')}...</p>
                <div className="w-full max-w-md">
                  <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden mb-7 border border-slate-200 shadow-inner">
                    <div className="h-full bg-indigo-600 transition-all duration-300 ease-out shadow-[0_0_30px_rgba(79,70,229,0.7)]" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="flex justify-between items-center px-3"><span className="text-[11px] font-black text-slate-300 uppercase tracking-widest">Adherence Engine</span><span className="text-[11px] font-black text-indigo-600">{Math.round(progress)}%</span></div>
                </div>
                {lockedTopic && (
                  <div className="mt-24 pt-14 border-t border-slate-100 w-full max-w-lg animate-in slide-in-from-bottom-6">
                    <p className="text-[10px] font-black uppercase text-slate-300 tracking-[0.45em] mb-5">Current Context</p>
                    <p className="text-xl font-bold text-slate-500 italic px-16 leading-tight">"{lockedTopic}"</p>
                  </div>
                )}
              </div>
            ) : result && status === AppStatus.SUCCESS ? (
              <div className="bg-white rounded-[5.5rem] shadow-3xl shadow-slate-200/50 overflow-hidden border border-slate-200/60 animate-in zoom-in-95 duration-1000">
                <div className="flex border-b border-slate-200/60 bg-slate-50/30 relative">
                  {['synopsis', 'worksheet', 'answers', 'latex'].map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-9 text-[11px] font-black uppercase tracking-[0.3em] transition-all border-b-2 ${activeTab === tab ? 'text-indigo-600 border-indigo-600 bg-white' : 'text-slate-400 border-transparent hover:text-slate-600'}`}>{tab}</button>
                  ))}
                  {activeTab !== 'latex' && (
                    <button onClick={() => handleExport(activeTab as any)} className="absolute right-12 top-1/2 -translate-y-1/2 p-5 bg-slate-900 text-white rounded-[1.5rem] hover:bg-indigo-600 transition-all flex items-center gap-3 group shadow-2xl" title="Export Documentation"><FileDown size={24} /></button>
                  )}
                </div>

                <div className="p-16 min-h-[700px] overflow-y-auto max-h-[1000px] scrollbar-hide">
                  {activeTab === 'synopsis' && (
                    <div className="space-y-14 animate-in fade-in slide-in-from-bottom-10 duration-700">
                      <div className="bg-indigo-50/50 border border-indigo-100 p-14 rounded-[4rem] flex items-start gap-12 shadow-sm">
                        <div className="w-20 h-20 bg-white text-indigo-600 rounded-[2.25rem] flex items-center justify-center shrink-0 shadow-2xl border border-indigo-100"><BookOpen size={40} /></div>
                        <div><p className="text-[12px] font-black uppercase tracking-[0.35em] text-indigo-700 mb-4">Lecture Synopsis</p><p className="text-xl text-indigo-900/60 font-medium leading-relaxed italic">Thematic deconstruction based on your specific synthesis logic.</p></div>
                      </div>
                      <LatexRenderer content={result.synopsis} />
                      <div className="pt-20 flex justify-center"><button onClick={() => setActiveTab('worksheet')} className="group flex items-center gap-6 px-14 py-7 bg-slate-900 text-white rounded-[3rem] hover:bg-indigo-600 hover:shadow-2xl transition-all shadow-2xl"><span className="text-sm font-black uppercase tracking-widest">Go to Worksheet</span><ChevronRight size={28} className="group-hover:translate-x-2 transition-all" /></button></div>
                    </div>
                  )}
                  {activeTab === 'worksheet' && (
                    <div className="space-y-24">
                      {result.questions.map((q) => (
                        <div key={q.id} className="relative group/q pb-20 border-b border-slate-100 last:border-0">
                          <div className="absolute right-0 top-0 opacity-0 group-hover/q:opacity-100 transition-all flex items-center gap-6">
                            <button onClick={() => setEditingQuestionId(editingQuestionId === q.id ? null : q.id)} className="w-14 h-14 bg-white border border-slate-200 rounded-[1.25rem] flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-200 shadow-xl"><Edit3 size={24} /></button>
                            <button onClick={() => setAiRefiningId(aiRefiningId === q.id ? null : q.id)} className="w-14 h-14 bg-indigo-600 rounded-[1.25rem] flex items-center justify-center text-white hover:bg-indigo-700 shadow-xl"><Wand2 size={24} /></button>
                          </div>
                          <div className="flex gap-14">
                            <span className="w-20 h-20 bg-slate-50 border border-slate-200/60 text-indigo-600 rounded-[2rem] flex items-center justify-center font-black text-3xl shrink-0 shadow-sm">{q.id}</span>
                            <div className="flex-1">
                              {editingQuestionId === q.id ? (
                                <div className="space-y-8 p-14 bg-slate-50 border border-indigo-200 rounded-[4.5rem] shadow-3xl shadow-indigo-100/40">
                                  <textarea className="w-full bg-white border border-slate-200 rounded-[3.5rem] p-12 text-2xl font-medium text-slate-900 focus:border-indigo-400 outline-none transition-all shadow-inner" rows={5} value={q.content} onChange={(e) => handleManualEdit(q.id, e.target.value)} />
                                  <button onClick={() => setEditingQuestionId(null)} className="px-14 py-6 bg-indigo-600 text-white rounded-[2rem] text-[12px] font-black uppercase shadow-2xl shadow-indigo-100">Apply Update</button>
                                </div>
                              ) : (
                                <div className="pt-4 text-slate-800 leading-relaxed text-3xl"><LatexRenderer content={q.content} /></div>
                              )}
                              {aiRefiningId === q.id && (
                                <div className="mt-16 p-14 bg-indigo-600 rounded-[5rem] shadow-[0_40px_80px_-20px_rgba(79,70,229,0.5)] animate-in slide-in-from-top-8 duration-700">
                                  <div className="flex gap-6"><input className="flex-1 bg-white/10 border border-white/20 rounded-[2.5rem] px-12 py-7 text-2xl text-white placeholder:text-white/25 outline-none focus:bg-white/20 transition-all" placeholder="Instruction..." value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAiRefine(q.id)} />
                                  <button disabled={isAiLoading} onClick={() => handleAiRefine(q.id)} className="w-24 h-24 bg-white text-indigo-600 rounded-[2rem] flex items-center justify-center hover:scale-105 transition-all shadow-2xl">{isAiLoading ? <Loader2 className="animate-spin" size={32} /> : <Send size={32} />}</button></div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {activeTab === 'answers' && (
                    <div className="space-y-24">{result.answers.map(a => (
                      <div key={a.id} className="pb-20 border-b border-slate-100 last:border-0 flex gap-14">
                        <span className="w-20 h-20 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-[2rem] flex items-center justify-center font-black text-3xl shrink-0 shadow-sm">{a.id}</span>
                        <div className="space-y-10 pt-4 flex-1">
                          <div className="text-4xl font-black text-indigo-900 leading-tight"><LatexRenderer content={`**Master Result:** ${a.finalAnswer}`} /></div>
                          <div className="p-14 bg-slate-50 border border-slate-200/60 rounded-[4.5rem] text-slate-600 text-2xl italic shadow-inner"><LatexRenderer content={`**Steps:** ${a.steps.join(' → ')}`} /></div>
                        </div>
                      </div>
                    ))}</div>
                  )}
                  {activeTab === 'latex' && (
                    <div className="bg-slate-950 rounded-[5.5rem] p-16 border border-slate-900 shadow-5xl relative overflow-hidden group">
                      <pre className="text-emerald-400 overflow-x-auto text-[16px] font-mono leading-relaxed">{result.latexCode}</pre>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[800px] border-2 border-dashed border-slate-200/60 rounded-[7rem] flex flex-col items-center justify-center text-slate-300 p-28 text-center group hover:border-indigo-100/50 hover:bg-white transition-all duration-1000 bg-slate-50/10">
                <div className="w-44 h-44 bg-slate-100 rounded-[5rem] flex items-center justify-center mb-16 group-hover:scale-110 transition-all duration-1000 shadow-inner border border-slate-200/40"><SearchCode size={96} className="opacity-10 group-hover:opacity-100 group-hover:text-indigo-400 transition-all duration-700" /></div>
                <h3 className="text-[16px] font-black uppercase tracking-[0.9em] text-slate-400 group-hover:text-indigo-600">Workspace Standby</h3>
                <p className="max-w-xl text-[16px] mt-12 uppercase leading-loose text-slate-400 font-bold tracking-[0.25em] px-20">Provide your <strong>Synthesis Logic</strong> and a source to begin.</p>
              </div>
            )}
          </div>
        </div>
      </main>
      
      <div className="fixed -bottom-64 -right-64 w-[900px] h-[900px] bg-indigo-500/5 blur-[180px] rounded-full pointer-events-none -z-10" />
      <div className="fixed -top-64 -left-64 w-[900px] h-[900px] bg-indigo-500/5 blur-[180px] rounded-full pointer-events-none -z-10" />
    </div>
  );
};

export default App;
