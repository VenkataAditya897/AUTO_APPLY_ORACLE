import { 
  User, Mail, MapPin, Phone, Linkedin, Github, Globe, Briefcase, FileText, 
  Plus, X, Upload, Save, CheckCircle, ChevronRight, ChevronDown, GraduationCap, Code, Target, Activity, Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import API from '@/services/api';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface MobileProfileProps {
  user: any;
  profile: any;
  setProfile: (profile: any) => void;
  loading: boolean;
  saving: boolean;
  saved: boolean;
  errors: Record<string, string>;
  handleSave: () => void;
  skillInput: string;
  setSkillInput: (val: string) => void;
  addSkill: () => void;
  handleResumeUpload: (e: any) => void;
  handleResumeDelete: () => void;
  handleArrayChange: (field: string, index: number, key: string, value: any) => void;
  removeArrayItem: (field: string, index: number) => void;
  addArrayItem: (field: string, template: any) => void;
  expandedSection: string | null;
  setExpandedSection: (val: string | null) => void;
}

function AutoGrowTextarea(props: any) {
  const handleInput = (e: any) => {
    e.target.style.height = 'auto';
    e.target.style.height = (e.target.scrollHeight) + 'px';
    if (props.onChange) props.onChange(e);
  };
  return <textarea {...props} onInput={handleInput} style={{ overflow: 'hidden', ...props.style }} />;
}

function ExpandableList({ items, renderItem, limit = 3 }: { items: any[], renderItem: (item: any, i: number) => React.ReactNode, limit?: number }) {
  const [expanded, setExpanded] = useState(false);
  const displayedItems = expanded ? items : items.slice(0, limit);
  return (
    <div className="space-y-4">
      {displayedItems.map((item, i) => renderItem(item, i))}
      {items.length > limit && (
        <button onClick={() => setExpanded(!expanded)} className="w-full py-3 text-primary font-bold text-xs uppercase tracking-wider bg-primary/5 hover:bg-primary/10 transition-colors rounded-xl flex items-center justify-center gap-2">
          {expanded ? 'Show Less' : `Show More (${items.length - limit} hidden)`}
        </button>
      )}
    </div>
  );
}


const formatMonthForInput = (dateStr: string) => {
  if (!dateStr || dateStr.toLowerCase() === 'present') return '';
  
  if (/^\d{4}-\d{2}$/.test(dateStr)) return dateStr;
  
  const parts = dateStr.split(/[\/-]/);
  if (parts.length === 2) {
    if (parts[0].length === 2 && parts[1].length === 4) {
      return `${parts[1]}-${parts[0]}`;
    } else if (parts[0].length === 4 && parts[1].length === 2) {
      return `${parts[0]}-${parts[1]}`;
    }
  }
  
  if (/^\d{4}$/.test(dateStr)) return `${dateStr}-01`;
  
  return '';
};

const YEARS = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() + 10 - i);

export default function MobileProfile({
  user, profile, setProfile, loading, saving, saved, errors, handleSave,
  skillInput, setSkillInput, addSkill, handleResumeUpload, handleResumeDelete,
  handleArrayChange, removeArrayItem, addArrayItem, expandedSection, setExpandedSection
}: MobileProfileProps) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ jobs: 0, emails: 0 });
  const [showAllSkills, setShowAllSkills] = useState(false);

  useEffect(() => {
    API.get('/analytics/dashboard?range=all')
      .then(res => setStats({ jobs: res.data.total_jobs || 0, emails: res.data.emails?.sent || 0 }))
      .catch(() => {});
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const calculateCompletion = () => {
    let score = 0;
    if (profile.firstName) score += 10;
    if (profile.lastName) score += 10;
    if (profile.phone) score += 10;
    if (profile.location) score += 10;
    if (profile.resumeUrl) score += 20;
    if (profile.skills?.length > 0) score += 10;
    if (profile.experience?.length > 0) score += 10;
    if (profile.education?.length > 0) score += 10;
    if (profile.projects?.length > 0) score += 10;
    return Math.min(100, score);
  };

  const completion = calculateCompletion();
  const connectedAccounts = (user?.isGoogleConnected ? 1 : 0) + (user?.isTelegramConnected ? 1 : 0) + (user?.hasGroqKey ? 1 : 0);

  return (
    <div className="space-y-4 pb-24">
      {/* Header section */}
      <div className="flex flex-col items-center justify-center pt-6 pb-4">
        <div className="relative mb-4">
          <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-br from-indigo-100 to-primary/10 border border-border shadow-sm flex items-center justify-center text-4xl font-extrabold text-primary">
            {profile.firstName?.[0] || 'U'}{profile.lastName?.[0] || ''}
          </div>
          <button onClick={() => setExpandedSection('personal')} className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary text-white rounded-xl flex items-center justify-center shadow-lg active:scale-95 transition-all">
            <User className="w-5 h-5" />
          </button>
        </div>
        <h2 className="text-xl font-bold text-text-primary tracking-tight">
          {profile.firstName} {profile.lastName}
        </h2>
        <p className="text-sm font-medium text-text-muted mt-1">{profile.email}</p>
        
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className={cn("badge px-3 py-1 font-bold text-[10px] tracking-widest uppercase rounded-full", user?.hasGroqKey ? "badge-green" : "badge-amber")}>
            {user?.hasGroqKey ? "GROQ Active" : "No GROQ Key"}
          </span>
          {profile.resumeUrl && (
            <span className="badge badge-green px-3 py-1 font-bold text-[10px] tracking-widest uppercase rounded-full flex items-center gap-1">
              <FileText className="w-3 h-3" /> Resume
            </span>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="-mx-2 px-2">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm flex flex-col items-center text-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center"><Briefcase className="w-3.5 h-3.5" /></div>
            <div>
              <p className="text-lg font-bold text-text-primary leading-tight">{stats.jobs}</p>
              <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Jobs</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm flex flex-col items-center text-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center"><Mail className="w-3.5 h-3.5" /></div>
            <div>
              <p className="text-lg font-bold text-text-primary leading-tight">{stats.emails}</p>
              <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Emails</p>
            </div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm flex flex-col items-center text-center gap-1.5">
            <div className="w-6 h-6 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center"><Target className="w-3.5 h-3.5" /></div>
            <div>
              <p className="text-lg font-bold text-text-primary leading-tight">{completion}%</p>
              <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Score</p>
            </div>
          </div>
        </div>
      </div>

      <div className="-mx-2 px-2 space-y-4">
        
        {/* Personal Information */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'personal' ? null : 'personal')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><User className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Personal Information</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'personal' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'personal' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border space-y-4 bg-gray-50/50">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">First Name</label>
                    <input type="text" value={profile.firstName} onChange={e => setProfile({...profile, firstName: e.target.value})} className="input h-[52px] text-sm rounded-lg bg-white" placeholder="First Name" />
                    {errors.firstName && <p className="text-xs text-red-500">{errors.firstName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Last Name</label>
                    <input type="text" value={profile.lastName} onChange={e => setProfile({...profile, lastName: e.target.value})} className="input h-[52px] text-sm rounded-lg bg-white" placeholder="Last Name" />
                    {errors.lastName && <p className="text-xs text-red-500">{errors.lastName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Phone</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-placeholder" />
                      <input type="tel" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} className="input h-[52px] pl-12 text-sm rounded-lg bg-white" placeholder="Phone" />
                    </div>
                    {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Location</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-placeholder" />
                      <input type="text" value={profile.location} onChange={e => setProfile({...profile, location: e.target.value})} className="input h-[52px] pl-12 text-sm rounded-lg bg-white" placeholder="Location" />
                    </div>
                    {errors.location && <p className="text-xs text-red-500">{errors.location}</p>}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Master Resume */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'resume' ? null : 'resume')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><FileText className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Master Resume</span>
              {profile.resumeUrl && <CheckCircle className="w-4 h-4 text-success" />}
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'resume' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'resume' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50">
                  {profile.resumeUrl ? (
                    <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-border shadow-sm">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-12 h-[52px] rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-bold text-text-primary truncate">{profile.resumeUrl.split('_').slice(1).join('_') || 'Resume.pdf'}</p>
                          <p className="text-xs font-semibold text-success uppercase">Active</p>
                        </div>
                      </div>
                      <button onClick={handleResumeDelete} className="p-3 text-error bg-red-50 hover:bg-red-100 rounded-xl ml-2 shrink-0 transition-colors">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <label className="w-full py-10 flex flex-col items-center justify-center bg-white border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-bg-secondary transition-colors">
                      <Upload className="w-8 h-8 mb-3 text-primary" />
                      <span className="text-sm font-bold text-primary uppercase tracking-wider">Upload Resume (PDF)</span>
                      <input type="file" hidden accept=".pdf,.doc,.docx" onChange={handleResumeUpload} />
                    </label>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'skills' ? null : 'skills')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Code className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Skills</span>
              <span className="bg-bg-secondary text-text-muted text-xs font-bold px-2.5 py-1 rounded-full">{profile.skills.length}</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'skills' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'skills' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50 space-y-4">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      className="input h-[52px] text-sm rounded-lg bg-white flex-1" 
                      placeholder="Add skill..." 
                      value={skillInput} 
                      onChange={e => setSkillInput(e.target.value)} 
                      onKeyDown={e => e.key === 'Enter' && addSkill()} 
                    />
                    <button onClick={addSkill} className="w-14 h-[52px] bg-primary text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-all">
                      <Plus className="w-6 h-6" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {profile.skills.slice(0, showAllSkills ? profile.skills.length : 10).map((skill: string) => (
                      <div key={skill} className="bg-white border border-border px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm">
                        <span className="text-sm font-bold">{skill}</span>
                        <button onClick={() => setProfile({...profile, skills: profile.skills.filter((s: string) => s !== skill)})} className="text-text-placeholder active:text-error transition-colors p-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {profile.skills.length > 10 && !showAllSkills && (
                    <button onClick={() => setShowAllSkills(true)} className="w-full py-3 text-primary font-bold text-xs uppercase tracking-wider bg-primary/5 rounded-xl">
                      Show All ({profile.skills.length})
                    </button>
                  )}
                  {showAllSkills && profile.skills.length > 10 && (
                    <button onClick={() => setShowAllSkills(false)} className="w-full py-3 text-primary font-bold text-xs uppercase tracking-wider bg-primary/5 rounded-xl">
                      Show Less
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Experience */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'experience' ? null : 'experience')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Briefcase className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Experience</span>
              <span className="bg-bg-secondary text-text-muted text-xs font-bold px-2.5 py-1 rounded-full">{profile.experience.length}</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'experience' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'experience' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50 space-y-4">
                  <ExpandableList 
                    items={profile.experience}
                    renderItem={(exp, i) => (
                      <div key={i} className="bg-white p-4 rounded-xl border border-border shadow-sm space-y-4 relative">
                        <button onClick={() => removeArrayItem('experience', i)} className="absolute top-4 right-4 text-text-placeholder active:text-error bg-gray-100 p-2 rounded-full">
                          <X className="w-4 h-4" />
                        </button>
                        
                        <div className="space-y-1.5 pr-10">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Role</label>
                          <input type="text" value={exp.role || ''} onChange={e => handleArrayChange('experience', i, 'role', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary" />
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Company</label>
                          <input type="text" value={exp.company || ''} onChange={e => handleArrayChange('experience', i, 'company', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center h-5">
                              <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Start</label>
                            </div>
                            <input type="month" value={formatMonthForInput(exp.start_date)} onChange={e => handleArrayChange('experience', i, 'start_date', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary w-full" />
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between h-5">
                              <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">End</label>
                              <label className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary cursor-pointer">
                                <input type="checkbox" checked={exp.end_date === 'Present'} onChange={e => handleArrayChange('experience', i, 'end_date', e.target.checked ? 'Present' : '')} className="rounded border-border text-primary focus:ring-primary w-3.5 h-3.5" />
                                Present
                              </label>
                            </div>
                            {exp.end_date === 'Present' ? (
                              <input type="text" disabled value="Present" className="input h-[52px] text-sm rounded-lg bg-bg-secondary/50 text-text-muted cursor-not-allowed border-dashed border-border w-full" />
                            ) : (
                              <input type="month" value={formatMonthForInput(exp.end_date)} onChange={e => handleArrayChange('experience', i, 'end_date', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary w-full" />
                            )}
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Description</label>
                          <AutoGrowTextarea value={exp.description || ''} onChange={(e: any) => handleArrayChange('experience', i, 'description', e.target.value)} className="input min-h-[100px] text-sm rounded-lg bg-bg-secondary py-3" />
                        </div>
                      </div>
                    )}
                  />
                  <button onClick={() => addArrayItem('experience', { role: '', company: '', start_date: '', end_date: '', description: '' })} className="w-full py-4 border-2 border-dashed border-border rounded-xl text-primary font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 bg-white active:bg-primary/5 transition-colors">
                    <Plus className="w-5 h-5" /> Add Experience
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Education */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'education' ? null : 'education')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center"><GraduationCap className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Education</span>
              <span className="bg-bg-secondary text-text-muted text-xs font-bold px-2.5 py-1 rounded-full">{profile.education.length}</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'education' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'education' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50 space-y-4">
                  <ExpandableList 
                    items={profile.education}
                    renderItem={(edu, i) => (
                      <div key={i} className="bg-white p-4 rounded-xl border border-border shadow-sm space-y-4 relative">
                        <button onClick={() => removeArrayItem('education', i)} className="absolute top-4 right-4 text-text-placeholder active:text-error bg-gray-100 p-2 rounded-full">
                          <X className="w-4 h-4" />
                        </button>
                        
                        <div className="space-y-1.5 pr-10">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Institution</label>
                          <input type="text" value={edu.college || ''} onChange={e => handleArrayChange('education', i, 'college', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary" />
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Degree</label>
                          <input type="text" value={edu.degree || ''} onChange={e => handleArrayChange('education', i, 'degree', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center h-5"><label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Start Year</label></div>
                            <div className="relative">
                              <select value={edu.start_year || ''} onChange={e => handleArrayChange('education', i, 'start_year', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary w-full appearance-none">
                                <option value="" disabled>Year</option>
                                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted pointer-events-none" />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center h-5"><label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">End Year</label></div>
                            <div className="relative">
                              <select value={edu.end_year || ''} onChange={e => handleArrayChange('education', i, 'end_year', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary w-full appearance-none">
                                <option value="" disabled>Year</option>
                                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted pointer-events-none" />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  />
                  <button onClick={() => addArrayItem('education', { college: '', degree: '', gpa: '', start_year: '', end_year: '' })} className="w-full py-4 border-2 border-dashed border-border rounded-xl text-emerald-600 font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 bg-white active:bg-emerald-50 transition-colors">
                    <Plus className="w-5 h-5" /> Add Education
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Projects */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'projects' ? null : 'projects')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center"><Code className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Projects</span>
              <span className="bg-bg-secondary text-text-muted text-xs font-bold px-2.5 py-1 rounded-full">{profile.projects.length}</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'projects' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'projects' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50 space-y-4">
                  <ExpandableList 
                    items={profile.projects}
                    renderItem={(proj, i) => (
                      <div key={i} className="bg-white p-4 rounded-xl border border-border shadow-sm space-y-4 relative">
                        <button onClick={() => removeArrayItem('projects', i)} className="absolute top-4 right-4 text-text-placeholder active:text-error bg-gray-100 p-2 rounded-full">
                          <X className="w-4 h-4" />
                        </button>
                        
                        <div className="space-y-1.5 pr-10">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Project Name</label>
                          <input type="text" value={proj.name || ''} onChange={e => handleArrayChange('projects', i, 'name', e.target.value)} className="input h-[52px] text-sm rounded-lg bg-bg-secondary" />
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">Description</label>
                          <AutoGrowTextarea value={proj.description || ''} onChange={(e: any) => handleArrayChange('projects', i, 'description', e.target.value)} className="input min-h-[100px] text-sm rounded-lg bg-bg-secondary py-3" />
                        </div>
                      </div>
                    )}
                  />
                  <button onClick={() => addArrayItem('projects', { name: '', tech: '', description: '' })} className="w-full py-4 border-2 border-dashed border-border rounded-xl text-indigo-600 font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 bg-white active:bg-indigo-50 transition-colors">
                    <Plus className="w-5 h-5" /> Add Project
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Social Links */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setExpandedSection(expandedSection === 'links' ? null : 'links')} className="w-full p-3 flex items-center justify-between active:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Globe className="w-5 h-5" /></div>
              <span className="text-base font-bold text-text-primary">Social Links</span>
            </div>
            <ChevronDown className={cn("w-5 h-5 text-text-placeholder transition-transform", expandedSection === 'links' && "rotate-180")} />
          </button>
          <AnimatePresence>
            {expandedSection === 'links' && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <div className="p-3 border-t border-border bg-gray-50/50 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">LinkedIn URL</label>
                    <div className="relative">
                      <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-placeholder" />
                      <input type="url" value={profile.linkedinUrl} onChange={e => setProfile({...profile, linkedinUrl: e.target.value})} className="input h-[52px] pl-12 text-sm rounded-lg bg-white" placeholder="https://linkedin.com/in/..." />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">GitHub URL</label>
                    <div className="relative">
                      <Github className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-placeholder" />
                      <input type="url" value={profile.githubUrl} onChange={e => setProfile({...profile, githubUrl: e.target.value})} className="input h-[52px] pl-12 text-sm rounded-lg bg-white" placeholder="https://github.com/..." />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Save Button floating on mobile */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-surface/95 backdrop-blur-md border-t border-border z-40 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <button 
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "btn-primary w-full h-[52px] flex items-center justify-center gap-3 text-base font-bold shadow-lg rounded-xl active:scale-95 transition-all",
            saved && "bg-success hover:bg-success border-success"
          )}
        >
          {saving ? (
            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : saved ? (
            <><CheckCircle className="w-5 h-5" /> Saved Successfully</>
          ) : (
            <><Save className="w-5 h-5" /> Save Changes</>
          )}
        </button>
      </div>
    </div>
  );
}
