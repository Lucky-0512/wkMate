
import React, { useState, useRef, useEffect } from 'react';
import { 
  Youtube, 
  Loader2, 
  CheckCircle2, 
  Sparkles,
  Upload,
  X,
  Video,
  MonitorPlay,
  MessageSquareQuote,
  Zap,
  ExternalLink,
  Cloud,
  Image as ImageIcon,
  AlertTriangle,
  Copy,
  Info,
  Globe,
  Settings2,
  Layers,
  SearchCode,
  ShieldAlert,
  FileText,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { AppStatus, WorksheetConfig, GeneratedOutput } from './types';
import { generateWorksheetData, generateDiagram, verifySourceTopic } from './services/geminiService';
import { driveService } from './services/googleDriveService';
import { exportToDocx } from './services/docxExportService';
import LatexRenderer from './components/LatexRenderer';

const App: React.FC = () => {
  const [config, setConfig] = useState<WorksheetConfig>({
    url: '',
    style: 'Standard Academic',
    questionCount: 10,
    criteria: ''
  });
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [result, setResult] = useState<GeneratedOutput | null>(null);
  const [googleDocLink, setGoogleDocLink] = useState<string | null>(null);
  const [isUploadingToDrive, setIsUploadingToDrive] = useState(false);
  const [activeTab, setActiveTab] = useState<'synopsis' | 'worksheet' | 'answers' | 'latex'>('worksheet');
  const [currentDrawingIndex, setCurrentDrawingIndex] = useState(0);
  const [totalDrawings, setTotalDrawings] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lockedTopic, setLockedTopic] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setConfig(prev => ({
          ...prev,
          file: {
            base64: base64String,
            mimeType: file.type || 'application/pdf',
            fileName: file.name
          }
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!config.url && !config.file) {
      alert("Please provide a lecture source.");
      return;
    }

    setResult(null);
    setGoogleDocLink(null);
    setErrorMessage(null);
    setLockedTopic(null);
    setCurrentDrawingIndex(0);

    setStatus(AppStatus.VALIDATING);
    try {
      if (config.url) {
        const topic = await verifySourceTopic(config.url);
        setLockedTopic(topic);
      }
    } catch (e: any) {
      setErrorMessage(e.message || "Could not verify source subject.");
      setStatus(AppStatus.ERROR);
      return;
    }

    setStatus(AppStatus.ANALYZING);
    try {
      const data = await generateWorksheetData(config);
      
      const itemsToDraw = [
        ...data.questions.filter(q => q.diagramPrompt),
        ...data.answers.filter(a => a.diagramPrompt)
      ];
      
      setTotalDrawings(itemsToDraw.length);

      if (itemsToDraw.length > 0) {
        setStatus(AppStatus.DRAWING);
        for (let i = 0; i < itemsToDraw.length; i++) {
          setCurrentDrawingIndex(i + 1);
          const item = itemsToDraw[i];
          try {
            const imageUrl = await generateDiagram(item.diagramPrompt!);
            item.imageUrl = imageUrl;
          } catch (err) {
            console.warn(`Visual Fail for ID: ${item.id}`);
          }
        }
      }
      
      setResult(data);
      setStatus(AppStatus.SUCCESS);
    } catch (error: any) {
      setErrorMessage(error.message || "Organic analysis was interrupted.");
      setStatus(AppStatus.ERROR);
    }
  };

  const handleDocxExport = () => {
    if (result) exportToDocx(result);
  };

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-indigo-100 font-inter text-slate-900">
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-2xl border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-2xl">
              <MonitorPlay size={26} fill="currentColor" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black text-slate-900 leading-none tracking-tighter uppercase italic">wkMate</span>
              <span className="text-[9px] font-black text-indigo-600 uppercase tracking-[0.4em] mt-1.5 opacity-70">Strict Organic Analysis</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-5 py-2.5 rounded-2xl shadow-inner">
            <Zap size={14} className="text-indigo-500 fill-indigo-500" />
            <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Memory Guard Active</span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white rounded-[3rem] shadow-2xl border border-slate-100 p-8 space-y-8">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">System Input</h2>
                <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">Target Lecture Source</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Youtube size={14} className="text-red-500" /> Lecture URL
                  </label>
                  <input 
                    type="url"
                    placeholder="Enter URL (Youtube, Web, etc...)"
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] focus:ring-4 focus:ring-indigo-500/5 transition-all text-sm font-semibold outline-none"
                    value={config.url}
                    onChange={(e) => setConfig({ ...config, url: e.target.value })}
                  />
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                    <ShieldAlert size={18} className="text-amber-600 shrink-0" />
                    <p className="text-[10px] text-amber-800 font-bold leading-relaxed">System performs a mandatory memory wipe before every run to ensure organic extraction.</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Video size={14} className="text-indigo-500" /> Or Attach File
                  </label>
                  {!config.file ? (
                    <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-slate-200 rounded-[1.5rem] p-8 flex flex-col items-center justify-center gap-3 bg-slate-50 hover:bg-white cursor-pointer group/upload transition-colors">
                      <Upload size={20} className="text-slate-400 group-hover:text-indigo-600" />
                      <span className="text-[11px] font-black text-slate-400 uppercase">Upload Lecture Media</span>
                      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                    </div>
                  ) : (
                    <div className="bg-indigo-600 text-white rounded-[1.5rem] p-5 flex items-center justify-between shadow-lg">
                      <span className="text-xs font-black uppercase truncate px-2">{config.file.fileName}</span>
                      <button onClick={() => setConfig({...config, file: undefined})} className="p-2 hover:bg-white/20 rounded-lg"><X size={16} /></button>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                   <div className="flex items-center justify-between">
                     <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Question Count</label>
                     <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-black">{config.questionCount}</span>
                   </div>
                   <input 
                    type="range" min="3" max="25" step="1" className="w-full accent-indigo-600"
                    value={config.questionCount}
                    onChange={(e) => setConfig({...config, questionCount: parseInt(e.target.value)})}
                   />
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                   <label className="text-[11px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                    <MessageSquareQuote size={16} /> Criteria
                  </label>
                  <textarea 
                    rows={3} className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] text-sm focus:border-indigo-400 outline-none transition-all placeholder:text-slate-300"
                    placeholder="Focus on specific topics..." 
                    value={config.criteria} 
                    onChange={(e) => setConfig({...config, criteria: e.target.value})}
                  />
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={status !== AppStatus.IDLE && status !== AppStatus.SUCCESS && status !== AppStatus.ERROR}
                className="w-full py-6 bg-slate-900 text-white rounded-[1.8rem] font-black uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl hover:bg-indigo-600 disabled:bg-slate-300"
              >
                {status === AppStatus.ANALYZING ? <Loader2 className="animate-spin" /> : status === AppStatus.DRAWING ? <ImageIcon className="animate-pulse" /> : <Sparkles />}
                {status === AppStatus.ANALYZING ? 'Organic Analysis...' : status === AppStatus.DRAWING ? `Rendering Visual ${currentDrawingIndex}/${totalDrawings}` : 'Run Deconstruction'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-8">
            {status === AppStatus.IDLE && (
              <div className="h-full min-h-[600px] bg-white border-4 border-dashed border-slate-100 rounded-[4rem] flex flex-col items-center justify-center p-12 text-slate-300">
                <SearchCode size={100} className="opacity-10 mb-6 text-indigo-600" />
                <h3 className="text-slate-400 font-black uppercase tracking-[0.4em] text-[12px]">Anti-Hallucination Guard Active</h3>
                <p className="text-slate-400 text-center mt-4 max-w-sm text-xs font-medium uppercase tracking-[0.2em] leading-relaxed">The agent will strictly deconstruct the provided source without memory overlap from previous sessions.</p>
              </div>
            )}

            {status === AppStatus.ERROR && (
               <div className="h-full min-h-[600px] bg-white rounded-[4rem] flex flex-col items-center justify-center p-12 space-y-8 shadow-xl border border-red-50">
                  <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center shadow-lg"><ShieldAlert size={48} /></div>
                  <div className="text-center max-w-md">
                    <h3 className="text-2xl font-black text-slate-900 mb-2 uppercase tracking-tight">Access Rejected</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed mb-6 bg-red-50/50 p-6 rounded-3xl border border-red-100">{errorMessage}</p>
                    <button onClick={() => setStatus(AppStatus.IDLE)} className="px-10 py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl">Restart System</button>
                  </div>
               </div>
            )}

            {(status === AppStatus.ANALYZING || status === AppStatus.DRAWING || status === AppStatus.VALIDATING) && (
              <div className="h-full min-h-[600px] bg-white rounded-[4rem] flex flex-col items-center justify-center p-12 space-y-10 shadow-xl border border-slate-50">
                <div className="relative">
                  <div className="w-32 h-32 border-[12px] border-indigo-600/5 rounded-full" />
                  <div className="absolute inset-0 w-32 h-32 border-[12px] border-indigo-600 border-t-transparent rounded-full animate-spin shadow-2xl shadow-indigo-100" />
                </div>
                <div className="text-center">
                  <h3 className="text-3xl font-black uppercase tracking-tighter mb-2 text-slate-900">
                    {status === AppStatus.VALIDATING ? 'Synchronizing Source' : status === AppStatus.DRAWING ? 'Rendering Assets' : 'Deconstructing Organic Content'}
                  </h3>
                  {lockedTopic && (
                    <div className="mt-4 px-8 py-3 bg-indigo-600 text-white rounded-2xl inline-block shadow-xl">
                      <p className="text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                        <Zap size={14} fill="white" /> Locked Topic: {lockedTopic}
                      </p>
                    </div>
                  )}
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse mt-6">Memory wipe initiated... Suppressing history...</p>
                </div>
              </div>
            )}

            {result && status === AppStatus.SUCCESS && (
              <div className="bg-white rounded-[4rem] shadow-2xl border border-slate-200 flex flex-col min-h-[800px] overflow-hidden animate-in fade-in duration-700">
                <div className="px-12 py-10 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between border-b gap-6">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg"><CheckCircle2 size={28} /></div>
                    <div className="flex flex-col">
                      <span className="text-sm font-black uppercase tracking-[0.2em] text-slate-900">Analysis Verified</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{result.questions.length} Practice Items Extracted</span>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={handleDocxExport} className="px-8 py-5 bg-slate-900 text-white rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl transition-all active:scale-95">
                      <FileText size={18} /> Export .DOCX
                    </button>
                    <button onClick={() => driveService.uploadToDrive(result).then(link => setGoogleDocLink(link))} className="px-8 py-5 bg-indigo-600 text-white rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl transition-all active:scale-95">
                      <Cloud size={18} /> G-Drive
                    </button>
                  </div>
                </div>

                <div className="flex border-b">
                  {[
                    {id: 'synopsis', label: 'Synopsis Analysis', icon: Layers},
                    {id: 'worksheet', label: 'Practice Sheet', icon: BookOpen},
                    {id: 'answers', label: 'Solution Guide', icon: Sparkles},
                    {id: 'latex', label: 'LaTeX Code', icon: Settings2}
                  ].map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`flex-1 py-8 text-[11px] font-black uppercase tracking-[0.2em] border-b-8 transition-all flex flex-col items-center gap-2 ${activeTab === t.id ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-400 hover:bg-slate-50'}`}>
                      <t.icon size={16} />{t.label}
                    </button>
                  ))}
                </div>

                <div className="p-16 overflow-y-auto max-h-[1000px]">
                  {activeTab === 'synopsis' && (
                    <div className="space-y-10 animate-in slide-in-from-bottom-4">
                      <LatexRenderer content={result.synopsis} />
                      {result.groundingSources && result.groundingSources.length > 0 && (
                        <div className="pt-8 border-t border-slate-100">
                          <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em] mb-4">Verification Citations</h4>
                          <div className="flex flex-wrap gap-3">
                            {result.groundingSources.map((source, i) => (
                              <a key={i} href={source.uri} target="_blank" className="px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-600 hover:border-indigo-300 transition-all flex items-center gap-2">
                                <Globe size={14} className="text-indigo-400" /> {source.title}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {activeTab === 'worksheet' && (
                    <div className="space-y-20 animate-in slide-in-from-bottom-4">
                      {result.questions.map((q) => (
                        <div key={q.id} className="space-y-10 group/item">
                           <div className="flex gap-10">
                            <span className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shrink-0 group-hover/item:bg-indigo-600 transition-all shadow-xl">
                              {q.id}
                            </span>
                            <div className="pt-2 flex-1"><LatexRenderer content={q.content} /></div>
                           </div>
                           {q.imageUrl && (
                             <div className="ml-24 rounded-[3.5rem] overflow-hidden border-[12px] border-slate-100 shadow-2xl max-w-2xl bg-white animate-in zoom-in duration-500">
                               <img src={q.imageUrl} alt={`Visual Q${q.id}`} className="w-full" />
                             </div>
                           )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'answers' && (
                    <div className="space-y-20 animate-in slide-in-from-bottom-4">
                      {result.answers.map((a) => (
                        <div key={a.id} className="space-y-10 p-12 bg-slate-50/50 rounded-[3.5rem] border border-slate-100 shadow-inner">
                          <div className="flex gap-10">
                            <span className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-lg">
                              {a.id}
                            </span>
                            <div className="flex-1 space-y-10">
                              <div className="text-2xl font-black text-slate-900 border-b-2 border-slate-200 pb-8">
                                <LatexRenderer content={a.finalAnswer} />
                              </div>
                              <div className="space-y-8">
                                <label className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.4em] flex items-center gap-2">
                                  <ChevronRight size={16} /> Pedagogical Derivation
                                </label>
                                <div className="space-y-8">
                                  {a.steps.map((step, idx) => (
                                    <div key={idx} className="flex gap-8 group/step bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm transition-all hover:border-indigo-300">
                                      <span className="w-10 h-10 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-1 group-hover/step:bg-indigo-600 group-hover/step:text-white transition-all">
                                        {idx + 1}
                                      </span>
                                      <div className="pt-2 flex-1"><LatexRenderer content={step} /></div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                          {a.imageUrl && (
                             <div className="ml-24 rounded-[3rem] overflow-hidden border-[12px] border-white shadow-2xl max-w-lg bg-white">
                               <img src={a.imageUrl} alt={`Visual Solution A${a.id}`} className="w-full" />
                             </div>
                           )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'latex' && (
                    <div className="space-y-8 animate-in slide-in-from-bottom-4">
                      <div className="flex items-center justify-between">
                         <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Pure LaTeX Source</p>
                         <button onClick={() => { navigator.clipboard.writeText(result.latexCode); alert("Copied."); }} className="text-indigo-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:text-indigo-800 transition-colors"><Copy size={12} /> Copy Source</button>
                      </div>
                      <pre className="bg-slate-900 text-indigo-100 p-12 rounded-[3.5rem] overflow-x-auto text-[13px] font-mono leading-relaxed shadow-2xl border border-slate-800">{result.latexCode}</pre>
                    </div>
                  )}
                </div>

                {googleDocLink && (
                  <div className="px-12 py-10 bg-emerald-50 border-t border-emerald-100 flex items-center justify-between animate-in slide-in-from-bottom duration-700">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg"><CheckCircle2 size={24} /></div>
                      <span className="text-[12px] font-black uppercase tracking-widest text-emerald-800">Resource Synced Successfully</span>
                    </div>
                    <a href={googleDocLink} target="_blank" className="bg-white px-10 py-5 rounded-2xl text-indigo-600 font-black text-[11px] flex items-center gap-3 border border-emerald-200 hover:shadow-2xl transition-all uppercase tracking-widest">
                      Open Document <ExternalLink size={18} />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
