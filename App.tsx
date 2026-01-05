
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
  Layers
} from 'lucide-react';
import { AppStatus, WorksheetConfig, GeneratedOutput } from './types';
import { generateWorksheetData, generateDiagram } from './services/geminiService';
import { driveService } from './services/googleDriveService';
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
  const [currentOrigin, setCurrentOrigin] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCurrentOrigin(window.location.origin);
  }, []);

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
      alert("Please provide a lecture URL or upload a file.");
      return;
    }
    setStatus(AppStatus.ANALYZING);
    setResult(null);
    setGoogleDocLink(null);
    
    try {
      const data = await generateWorksheetData(config);
      setResult(data);
      
      const questionsWithPrompts = data.questions.filter(q => q.diagramPrompt);
      if (questionsWithPrompts.length > 0) {
        setStatus(AppStatus.DRAWING);
        for (let i = 0; i < questionsWithPrompts.length; i++) {
          setCurrentDrawingIndex(i + 1);
          const q = questionsWithPrompts[i];
          try {
            const imageUrl = await generateDiagram(q.diagramPrompt!);
            q.imageUrl = imageUrl;
          } catch (err) {
            console.error("Image generation failed for Q", q.id);
          }
        }
      }
      
      setStatus(AppStatus.SUCCESS);
    } catch (error) {
      console.error(error);
      setStatus(AppStatus.ERROR);
    }
  };

  const handleDriveExport = async () => {
    if (!result) return;
    
    if (!driveService.isConfigured()) {
      alert(`SETUP REQUIRED:\n\n1. In Google Cloud Console, add this URL to "Authorized JavaScript Origins":\n${currentOrigin}\n\n2. LEAVE "Authorized Redirect URIs" EMPTY.\n\n3. Ensure your Client ID is pasted into 'services/googleDriveService.ts'.`);
      return;
    }

    setIsUploadingToDrive(true);
    try {
      const link = await driveService.uploadToDrive(result);
      setGoogleDocLink(link);
    } catch (error: any) {
      console.error("Drive upload failed:", error);
      alert(`Google Drive Error: ${error.message || "Action failed"}. \n\nCheck your Whitelist for: ${currentOrigin}`);
    } finally {
      setIsUploadingToDrive(false);
    }
  };

  const copyOrigin = () => {
    navigator.clipboard.writeText(currentOrigin);
    alert("Copied! Whitelist this in Google Console > Authorized JavaScript Origins.");
  };

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-indigo-100 font-inter">
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-2xl border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-2xl rotate-2 hover:rotate-0 transition-transform cursor-pointer">
              <MonitorPlay size={26} fill="currentColor" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black text-slate-900 leading-none tracking-tighter">wkMate</span>
              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.3em] mt-1.5">Elite AI Observer</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
             {!driveService.isConfigured() && (
                <div className="hidden lg:flex items-center gap-3 bg-amber-50 border border-amber-200 px-5 py-3 rounded-2xl animate-pulse">
                  <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest leading-none mb-1">G-Drive Setup Needed</span>
                    <button onClick={copyOrigin} className="text-[10px] font-mono font-bold text-amber-600 flex items-center gap-1.5 hover:text-amber-800 transition-colors bg-white/50 px-2 py-0.5 rounded border border-amber-200">
                      {currentOrigin} <Copy size={10} />
                    </button>
                  </div>
                </div>
             )}
            <div className="hidden md:flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-5 py-2.5 rounded-2xl shadow-inner">
              <Zap size={14} className="text-indigo-500 fill-indigo-500" />
              <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Multi-Modality Active</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-12 gap-10">
          
          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/60 border border-slate-100 p-8 space-y-10">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Configuration</h2>
                <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">Setup source & style</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2.5">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2.5">
                    <Youtube size={14} className="text-red-500" /> Lecture URL
                  </label>
                  <input 
                    type="url"
                    placeholder="Youtube, Drive or Web link..."
                    className="w-full px-6 py-4.5 bg-slate-50 border border-slate-200 rounded-[1.5rem] focus:ring-8 focus:ring-indigo-500/5 transition-all text-sm font-semibold outline-none"
                    value={config.url}
                    onChange={(e) => setConfig({ ...config, url: e.target.value })}
                  />
                </div>

                <div className="space-y-2.5">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2.5">
                    <Video size={14} className="text-indigo-500" /> Or Attach File
                  </label>
                  {!config.file ? (
                    <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-slate-200 rounded-[1.5rem] p-8 flex flex-col items-center justify-center gap-3 bg-slate-50 hover:bg-white cursor-pointer group/upload transition-colors">
                      <Upload size={20} className="text-slate-400 group-hover:text-indigo-600" />
                      <span className="text-[11px] font-black text-slate-400 uppercase">Upload Lecture Media</span>
                      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                    </div>
                  ) : (
                    <div className="bg-indigo-600 text-white rounded-[1.5rem] p-5 flex items-center justify-between shadow-lg shadow-indigo-100">
                      <span className="text-xs font-black uppercase truncate px-2">{config.file.fileName}</span>
                      <button onClick={() => setConfig({...config, file: undefined})} className="p-2 hover:bg-white/20 rounded-lg"><X size={16} /></button>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-6 border-t border-slate-100">
                   <div className="flex items-center justify-between">
                     <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2.5">
                      <Settings2 size={16} className="text-indigo-600" /> Question Count
                    </label>
                    <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-black">{config.questionCount}</span>
                   </div>
                   <input 
                    type="range" 
                    min="3" 
                    max="20" 
                    step="1"
                    className="w-full accent-indigo-600"
                    value={config.questionCount}
                    onChange={(e) => setConfig({...config, questionCount: parseInt(e.target.value)})}
                   />
                </div>

                <div className="space-y-3 pt-6 border-t border-slate-100">
                   <label className="text-[11px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2.5">
                    <MessageSquareQuote size={16} /> Criteria / Instructions
                  </label>
                  <textarea 
                    rows={4} 
                    className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-[1.5rem] text-sm focus:border-indigo-400 outline-none transition-all placeholder:text-slate-300"
                    placeholder="e.g. Focus on Newtonian physics, include 2 hard diagram questions, and use a humorous teaching style." 
                    value={config.criteria} 
                    onChange={(e) => setConfig({...config, criteria: e.target.value})}
                  />
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={status === AppStatus.ANALYZING || status === AppStatus.DRAWING}
                className="w-full py-6 bg-slate-900 text-white rounded-[1.8rem] font-black uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl shadow-slate-200 hover:bg-indigo-600 disabled:bg-slate-300"
              >
                {status === AppStatus.ANALYZING ? <Loader2 className="animate-spin" /> : status === AppStatus.DRAWING ? <ImageIcon className="animate-pulse" /> : <Sparkles />}
                {status === AppStatus.ANALYZING ? 'Observing Source...' : status === AppStatus.DRAWING ? `Drawing Q${currentDrawingIndex}...` : 'Generate Worksheet'}
              </button>
            </div>

            {result?.groundingSources && result.groundingSources.length > 0 && (
              <div className="bg-white rounded-[2.5rem] p-8 space-y-6 shadow-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <Globe className="text-indigo-500" size={18} />
                  <span className="font-black uppercase text-[10px] tracking-widest text-slate-900">Verified Grounding</span>
                </div>
                <div className="space-y-3">
                  {result.groundingSources.map((source, i) => (
                    <a 
                      key={i} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                    >
                      <div className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 text-[10px] font-black shrink-0">{i + 1}</div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold text-slate-700 truncate group-hover:text-indigo-600 transition-colors">{source.title}</span>
                        <span className="text-[9px] text-slate-400 truncate font-mono uppercase tracking-tighter">{new URL(source.uri).hostname}</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {status === AppStatus.IDLE && (
              <div className="h-full min-h-[600px] bg-white border-4 border-dashed border-slate-100 rounded-[4rem] flex flex-col items-center justify-center p-12 text-slate-300">
                <div className="relative mb-8">
                   <div className="absolute inset-0 bg-indigo-500/10 blur-[80px] rounded-full" />
                   <MonitorPlay size={100} className="relative opacity-20" />
                </div>
                <h3 className="text-slate-400 font-black uppercase tracking-[0.4em] text-[12px]">System Ready for Input</h3>
                <p className="mt-4 text-slate-300 text-xs font-medium text-center max-w-xs leading-relaxed">Paste a lecture URL or upload a video/document to begin organic content synthesis.</p>
              </div>
            )}

            {(status === AppStatus.ANALYZING || status === AppStatus.DRAWING) && (
              <div className="h-full min-h-[600px] bg-white rounded-[4rem] flex flex-col items-center justify-center p-12 space-y-8 shadow-xl border border-slate-50">
                <div className="relative">
                   <div className="absolute inset-0 bg-indigo-600 blur-[60px] opacity-20 animate-pulse" />
                   <div className="w-32 h-32 border-[12px] border-indigo-600 border-t-transparent rounded-full animate-spin shadow-2xl shadow-indigo-100" />
                </div>
                <div className="text-center">
                  <h3 className="text-3xl font-black uppercase tracking-tighter mb-2 text-slate-900">
                    {status === AppStatus.DRAWING ? 'Rendering Visuals' : 'Deep Analysis'}
                  </h3>
                  <p className="text-indigo-600 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse">
                    {status === AppStatus.DRAWING ? `Scientific Illustration Q${currentDrawingIndex}...` : 'Synthesizing knowledge structure...'}
                  </p>
                </div>
              </div>
            )}

            {result && status === AppStatus.SUCCESS && (
              <div className="bg-white rounded-[4rem] shadow-2xl border border-slate-200 flex flex-col min-h-[800px] overflow-hidden">
                <div className="px-12 py-10 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between border-b gap-6">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200">
                      <CheckCircle2 size={28} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-black uppercase tracking-[0.2em] text-slate-900">Worksheet Synthesized</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">{config.questionCount} Questions • LaTeX Ready • Multi-Modal</span>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={handleDriveExport} 
                      disabled={isUploadingToDrive}
                      className="px-8 py-5 bg-indigo-600 text-white rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl shadow-indigo-200 transition-all hover:bg-indigo-700 disabled:opacity-50 active:scale-95"
                    >
                      {isUploadingToDrive ? <Loader2 size={18} className="animate-spin" /> : <Cloud size={18} />} 
                      {googleDocLink ? 'Uploaded' : 'Export to G-Doc'}
                    </button>
                  </div>
                </div>

                <div className="flex border-b">
                  {[
                    {id: 'synopsis', label: 'Synopsis', icon: Layers},
                    {id: 'worksheet', label: 'Practice Sheet', icon: MessageSquareQuote},
                    {id: 'answers', label: 'Answer Key', icon: Sparkles},
                    {id: 'latex', label: 'LaTeX Code', icon: Settings2}
                  ].map((t) => (
                    <button 
                      key={t.id}
                      onClick={() => setActiveTab(t.id as any)}
                      className={`flex-1 py-8 text-[11px] font-black uppercase tracking-[0.2em] border-b-8 transition-all flex flex-col items-center gap-2 ${activeTab === t.id ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-400 hover:bg-slate-50'}`}
                    >
                      <t.icon size={16} />
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-16">
                  {activeTab === 'synopsis' && <LatexRenderer content={result.synopsis} />}
                  {activeTab === 'worksheet' && (
                    <div className="space-y-16">
                      {result.questions.map((q) => (
                        <div key={q.id} className="space-y-10 group/item">
                           <div className="flex gap-10">
                            <span className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-2xl group-hover/item:bg-indigo-600 transition-all duration-500 group-hover/item:-rotate-6">
                              {q.id}
                            </span>
                            <div className="pt-2 flex-1"><LatexRenderer content={q.content} /></div>
                           </div>
                           {q.imageUrl && (
                             <div className="ml-24 rounded-[3.5rem] overflow-hidden border-[12px] border-slate-50 shadow-2xl max-w-2xl bg-white hover:scale-[1.02] transition-transform duration-500">
                               <img src={q.imageUrl} alt={`Diagram for Q${q.id}`} className="w-full h-auto" />
                             </div>
                           )}
                        </div>
                      ))}
                    </div>
                  )}
                  {activeTab === 'answers' && <LatexRenderer content={result.answerKey} />}
                  {activeTab === 'latex' && (
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                         <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">LaTeX Technical Source</p>
                         <button 
                           onClick={() => {
                             navigator.clipboard.writeText(result.latexCode);
                             alert("LaTeX code copied to clipboard!");
                           }}
                           className="flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase tracking-widest hover:text-indigo-800"
                         >
                           <Copy size={14} /> Copy Source
                         </button>
                      </div>
                      <pre className="bg-slate-900 text-indigo-100 p-12 rounded-[3rem] overflow-x-auto text-[14px] leading-relaxed shadow-2xl border border-slate-800 font-mono">{result.latexCode}</pre>
                    </div>
                  )}
                </div>

                {googleDocLink && (
                  <div className="px-12 py-10 bg-emerald-50 border-t border-emerald-100 flex items-center justify-between animate-in slide-in-from-bottom-10 duration-500">
                    <div className="flex items-center gap-4">
                      <CheckCircle2 className="text-emerald-500" size={20} />
                      <span className="text-[11px] font-black uppercase tracking-widest text-emerald-800">Your editable G-Doc is ready for use</span>
                    </div>
                    <a href={googleDocLink} target="_blank" className="bg-white px-8 py-4 rounded-2xl text-indigo-600 font-black text-[11px] flex items-center gap-3 border border-emerald-200 hover:shadow-xl transition-all hover:-translate-y-1 active:translate-y-0 uppercase tracking-widest">
                      Open Cloud Doc <ExternalLink size={16} />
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
