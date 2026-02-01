
import React, { useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, Loader2 } from 'lucide-react';
import { UploadedFile } from '../types';

interface FileUploadProps {
  onFilesUploaded: (files: File[]) => void;
  files: UploadedFile[];
  onRemoveFile: (id: string) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFilesUploaded, files, onRemoveFile }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onFilesUploaded(Array.from(e.target.files));
    }
  };

  return (
    <div className="space-y-4">
      <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 hover:border-indigo-400 transition-colors bg-white/50 group">
        <label className="flex flex-col items-center justify-center cursor-pointer">
          <Upload className="w-10 h-10 text-slate-400 group-hover:text-indigo-500 mb-2 transition-colors" />
          <span className="text-sm font-medium text-slate-600">Click to upload or drag documents</span>
          <span className="text-xs text-slate-400 mt-1">PDF, TXT, MD, JSON</span>
          <input 
            type="file" 
            multiple 
            accept=".pdf,.txt,.md,.json" 
            className="hidden" 
            onChange={handleFileChange} 
          />
        </label>
      </div>

      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
        {files.map(file => (
          <div key={file.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
            <div className="flex items-center space-x-3 truncate">
              <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
              <div className="truncate">
                <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                {/* Fixed: Use chunkCount instead of non-existent chunks property */}
                <p className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(1)} KB • {file.chunkCount ?? 0} chunks</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {file.status === 'processing' ? (
                <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />
              ) : file.status === 'ready' ? (
                <CheckCircle className="w-4 h-4 text-emerald-500" />
              ) : null}
              <button 
                onClick={() => onRemoveFile(file.id)}
                className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FileUpload;
