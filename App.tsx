
import React, { useState, useCallback, useEffect } from 'react';
import { Layout, FileText, Database, ShieldAlert, BookOpen, Trash2, Wifi, WifiOff } from 'lucide-react';
import { RagState, UploadedFile, ChatMessage } from './types';
import { api } from './services/api';
import FileUpload from './components/FileUpload';
import ChatInterface from './components/ChatInterface';

const App: React.FC = () => {
  const [state, setState] = useState<RagState>({
    files: [],
    messages: [],
    isProcessing: false,
    error: null,
    backendOnline: false
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Check backend health on mount
  useEffect(() => {
    const checkStatus = async () => {
      const isOnline = await api.checkHealth();
      setState(prev => ({ ...prev, backendOnline: isOnline }));
    };
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleFilesUploaded = useCallback(async (newFiles: File[]) => {
    if (!state.backendOnline) {
      setState(prev => ({ ...prev, error: "Backend is offline. Please start the Python server." }));
      return;
    }

    setState(prev => ({ ...prev, isProcessing: true, error: null }));
    
    for (const file of newFiles) {
      try {
        const result = await api.uploadFile(file);
        const uploadedFile: UploadedFile = {
          id: result.id,
          name: result.name,
          size: file.size,
          status: 'ready',
          chunkCount: result.chunkCount
        };
        setState(prev => ({ ...prev, files: [...prev.files, uploadedFile] }));
      } catch (err) {
        setState(prev => ({ ...prev, error: `Failed to upload ${file.name}` }));
      }
    }
    
    setState(prev => ({ ...prev, isProcessing: false }));
  }, [state.backendOnline]);

  const handleRemoveFile = (id: string) => {
    setState(prev => ({
      ...prev,
      files: prev.files.filter(f => f.id !== id)
    }));
    // Note: In a real app, you'd also tell the backend to remove this document's chunks
  };

  const clearChat = async () => {
    try {
      await api.clearDocuments();
      setState(prev => ({ ...prev, messages: [], files: [] }));
    } catch (err) {
      setState(prev => ({ ...prev, error: "Failed to clear documents on backend." }));
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!state.backendOnline) {
      setState(prev => ({ ...prev, error: "Cannot send message: Backend offline." }));
      return;
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setState(prev => ({ 
      ...prev, 
      messages: [...prev.messages, userMsg],
      isProcessing: true,
      error: null
    }));

    try {
      const response = await api.chat(text);

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.answer,
        timestamp: Date.now(),
        sources: response.sources,
      };

      setState(prev => ({ 
        ...prev, 
        messages: [...prev.messages, aiMsg],
        isProcessing: false 
      }));
    } catch (err) {
      setState(prev => ({ 
        ...prev, 
        isProcessing: false,
        error: "Backend communication error."
      }));
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900">
      {/* Sidebar */}
      <aside className={`${isSidebarOpen ? 'w-80' : 'w-0'} bg-white border-r border-slate-200 transition-all duration-300 flex flex-col shrink-0 overflow-hidden`}>
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <Database size={20} />
            </div>
            <h1 className="font-bold text-slate-800 tracking-tight">Chat with Docs</h1>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <BookOpen className="w-3 h-3" /> Documents
            </h3>
            <FileUpload 
              onFilesUploaded={handleFilesUploaded} 
              files={state.files} 
              onRemoveFile={handleRemoveFile} 
            />
          </section>

          {state.files.length > 0 && (
            <section className="pt-4 border-t border-slate-100">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Storage Info</h3>
               <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                  <p className="text-xs text-indigo-700 font-medium">Documents are currently stored in the Python backend memory.</p>
               </div>
            </section>
          )}
        </div>

        <div className="p-4 border-t border-slate-100">
          <button 
            onClick={clearChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
          >
            <Trash2 size={16} /> Reset Backend Store
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0">
        <header className="h-16 flex items-center px-6 border-b border-slate-200 bg-white justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            >
              <Layout size={20} />
            </button>
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${state.backendOnline ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
              {state.backendOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              {state.backendOnline ? 'Backend Live' : 'Backend Offline'}
            </div>
          </div>

          {state.error && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg border border-red-100 animate-in fade-in slide-in-from-top-2">
              <ShieldAlert size={14} />
              <span className="text-xs font-medium">{state.error}</span>
              <button onClick={() => setState(s => ({...s, error: null}))} className="hover:bg-red-200 rounded p-0.5 ml-2">
                 <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-4">
             <div className="text-right hidden sm:block">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Backend Engine</p>
                <p className="text-xs font-semibold text-slate-700">Python + Gemini 3</p>
             </div>
             <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <FileText className="w-4 h-4 text-slate-500" />
             </div>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8 overflow-hidden">
          <div className="max-w-4xl mx-auto h-full flex flex-col">
            <ChatInterface 
              messages={state.messages} 
              onSendMessage={handleSendMessage}
              isLoading={state.isProcessing}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
