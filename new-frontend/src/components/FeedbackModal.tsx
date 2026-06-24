import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MessageSquare, Send, CheckCircle2, AlertCircle, UploadCloud, FileImage, Trash2 } from 'lucide-react';
import API from '@/services/api';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FeedbackModal({ isOpen, onClose }: FeedbackModalProps) {
  const [content, setContent] = useState('');
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (files: FileList | null) => {
    if (!files) return;
    
    setError('');
    const newFiles = Array.from(files);
    
    const validFiles = newFiles.filter(file => {
      if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
        setError('Only PNG, JPG, and WEBP formats are supported');
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('Each screenshot must be less than 10MB');
        return false;
      }
      return true;
    });

    if (screenshots.length + validFiles.length > 5) {
      setError('You can only attach up to 5 screenshots');
      setScreenshots(prev => [...prev, ...validFiles].slice(0, 5));
    } else {
      setScreenshots(prev => [...prev, ...validFiles]);
    }
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('content', content);
    screenshots.forEach(file => {
      formData.append('screenshots', file);
    });

    try {
      const response = await API.post('/feedback/', formData, {
        headers: {
          'Content-Type': undefined,
        },
      });

      if (response.status !== 200) {
        throw new Error('Failed to submit feedback');
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setContent('');
        setScreenshots([]);
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-border flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-border flex items-center justify-between bg-bg shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-text-primary leading-tight">Give Feedback</h2>
                  <p className="text-xs font-medium text-text-muted mt-0.5 line-clamp-2">Describe the issue and optionally attach screenshots to help us investigate faster.</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-text-muted transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 bg-white overflow-y-auto">
              {success ? (
                <div className="py-8 flex flex-col items-center justify-center text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-16 h-16 rounded-full bg-success-light flex items-center justify-center mb-4"
                  >
                    <CheckCircle2 className="w-8 h-8 text-success" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-text-primary mb-2">Thank you!</h3>
                  <p className="text-text-muted font-medium">Your feedback has been sent anonymously.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label className="block text-sm font-bold text-text-secondary mb-2">
                      What can we do better?
                    </label>
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Share your thoughts, feature requests, or report a bug..."
                      className="w-full min-h-[150px] p-4 bg-bg rounded-xl border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all text-text-primary font-medium"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-bold text-text-secondary mb-2">
                      Attach Screenshots <span className="text-xs font-medium text-text-muted">(Optional, up to 5)</span>
                    </label>
                    <div 
                      className={`border-2 border-dashed rounded-xl p-4 sm:p-6 text-center transition-all cursor-pointer relative ${isDragging ? "border-primary bg-primary/5" : "border-border hover:border-text-placeholder bg-bg"}`}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        handleFileChange(e.dataTransfer.files);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/png,image/jpeg,image/jpg,image/webp" 
                        multiple 
                        onChange={(e) => handleFileChange(e.target.files)}
                      />
                      <UploadCloud className="w-6 h-6 sm:w-8 sm:h-8 text-text-placeholder mx-auto mb-2" />
                      <p className="text-xs sm:text-sm font-medium text-text-secondary">
                        Drag screenshots here or <span className="text-primary font-bold">click to upload</span>
                      </p>
                      <p className="text-[10px] sm:text-xs text-text-muted mt-1">PNG, JPG, WEBP up to 10MB each</p>
                    </div>

                    {screenshots.length > 0 && (
                      <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {screenshots.map((file, idx) => (
                          <div key={idx} className="relative aspect-square rounded-lg border border-border overflow-hidden group">
                            <img 
                              src={URL.createObjectURL(file)} 
                              alt={`Screenshot ${idx + 1}`} 
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); removeScreenshot(idx); }}
                                className="p-1.5 bg-danger text-white rounded-md hover:bg-red-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="mb-4 flex items-center gap-2 p-3 bg-danger-light text-danger text-sm font-bold rounded-lg border border-danger-border">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <div className="flex flex-row justify-end gap-2 sm:gap-3 mt-4 sm:mt-6">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 sm:flex-none sm:w-auto px-3 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-text-secondary hover:bg-gray-100 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !content.trim()}
                      className="flex-1 sm:flex-none sm:w-auto justify-center px-3 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 flex items-center gap-1.5 sm:gap-2 transition-colors shadow-sm"
                    >
                      {loading ? (
                        <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span className="truncate">Send Anonymous Feedback</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
