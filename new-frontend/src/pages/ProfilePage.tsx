import { useState, useEffect } from 'react';
import { 
  User, Mail, MapPin, Phone, Linkedin, Github, Globe, Briefcase, FileText, 
  Plus, X, Upload, Save, CheckCircle, ChevronDown, ChevronRight, GraduationCap, Code, Award
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import API from '@/services/api';
import { cn, processSkillsInput } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

import { isMobileApp } from '@/mobile/utils/platform';
import MobileProfile from '@/mobile/pages/MobileProfile';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Constants
  const MONTHS = [
    { value: '01', label: 'January' }, { value: '02', label: 'February' },
    { value: '03', label: 'March' }, { value: '04', label: 'April' },
    { value: '05', label: 'May' }, { value: '06', label: 'June' },
    { value: '07', label: 'July' }, { value: '08', label: 'August' },
    { value: '09', label: 'September' }, { value: '10', label: 'October' },
    { value: '11', label: 'November' }, { value: '12', label: 'December' }
  ];
  const YEARS = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() + 10 - i);

  const parseDate = (dateStr: string) => {
    if (!dateStr || dateStr.toLowerCase() === 'present') return { month: '', year: '', isPresent: dateStr.toLowerCase() === 'present' };
    const parts = dateStr.split('-');
    if (parts.length === 2) return { year: parts[0], month: parts[1], isPresent: false };
    return { month: '', year: '', isPresent: false };
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    let firstErrorElementId: string | null = null;

    const addError = (key: string, msg: string, id?: string) => {
      newErrors[key] = msg;
      if (id && !firstErrorElementId) firstErrorElementId = id;
    };

    if (!profile.firstName?.trim()) addError('firstName', 'First name required', 'input-firstName');
    if (!profile.lastName?.trim()) addError('lastName', 'Last name required', 'input-lastName');
    
    if (!profile.phone?.trim()) addError('phone', 'Phone required', 'input-phone');
    else if (!/^\d+$/.test(profile.phone.trim())) addError('phone', 'Phone number must contain only digits', 'input-phone');

    if (!profile.location?.trim()) addError('location', 'Location required', 'input-location');

    if (profile.linkedinUrl?.trim() && !/^(https?:\/\/)?(www\.)?linkedin\.com\/.*$/.test(profile.linkedinUrl.trim())) {
      addError('linkedinUrl', 'Please enter a valid LinkedIn URL', 'input-linkedinUrl');
    }
    if (profile.githubUrl?.trim() && !/^(https?:\/\/)?(www\.)?github\.com\/.*$/.test(profile.githubUrl.trim())) {
      addError('githubUrl', 'Please enter a valid GitHub URL', 'input-githubUrl');
    }

    if (!profile.skills || profile.skills.length === 0) {
      addError('skills', 'Add at least one skill', 'input-skills');
    }

    profile.experience?.forEach((exp: any, i: number) => {
      if (!exp.company?.trim()) addError(`exp-${i}-company`, 'Company required', `input-exp-${i}-company`);
      if (!exp.role?.trim()) addError(`exp-${i}-role`, 'Role required', `input-exp-${i}-role`);
      if (!exp.description?.trim()) addError(`exp-${i}-description`, 'Description required', `input-exp-${i}-description`);
      
      const start = parseDate(exp.start_date || '');
      if (!start.month || !start.year) addError(`exp-${i}-startDate`, 'Start date required', `input-exp-${i}-startDate`);
      
      const end = parseDate(exp.end_date || '');
      if (!end.isPresent && (!end.month || !end.year)) {
        addError(`exp-${i}-endDate`, 'End date required', `input-exp-${i}-endDate`);
      }
    });

    profile.education?.forEach((edu: any, i: number) => {
      if (!edu.college?.trim()) addError(`edu-${i}-college`, 'College required', `input-edu-${i}-college`);
      if (!edu.degree?.trim()) addError(`edu-${i}-degree`, 'Degree required', `input-edu-${i}-degree`);
      if (!edu.start_year?.trim()) addError(`edu-${i}-startYear`, 'Start year required', `input-edu-${i}-startYear`);
      if (!edu.end_year?.trim()) addError(`edu-${i}-endYear`, 'End year required', `input-edu-${i}-endYear`);
    });

    profile.projects?.forEach((proj: any, i: number) => {
      if (!proj.name?.trim()) addError(`proj-${i}-name`, 'Project name required', `input-proj-${i}-name`);
      if (!proj.description?.trim()) addError(`proj-${i}-description`, 'Description required', `input-proj-${i}-description`);
    });

    profile.certifications?.forEach((cert: any, i: number) => {
      if (!cert.name?.trim()) addError(`cert-${i}-name`, 'Certification name required', `input-cert-${i}-name`);
      if (!cert.year?.trim()) addError(`cert-${i}-year`, 'Year required', `input-cert-${i}-year`);
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      if (firstErrorElementId) {
        document.getElementById(firstErrorElementId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }
    return true;
  };
  
  // UI State for expanding sections
  const [expandedSection, setExpandedSection] = useState<string | null>('experience');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get('/profile');
        const data = response.data;
        const prof = data.profile || {};
        
        setProfile({
          firstName: prof.first_name || '',
          lastName: prof.last_name || '',
          email: user?.email || '',
          phone: prof.phone || '',
          location: prof.location || '',
          linkedinUrl: prof.linkedin || '',
          githubUrl: prof.github || '',
          resumeUrl: prof.resume_url || '',
          totalExperience: prof.total_experience || '',
          skills: (data.skills || []).map((s: any) => s.name),
          experience: data.experience || [],
          projects: data.projects || [],
          education: data.education || [],
          certifications: data.certifications || []
        });
      } catch (error) {
        console.error('Failed to fetch profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      await API.post('/profile/', {
        first_name: profile.firstName,
        last_name: profile.lastName,
        phone: profile.phone,
        location: profile.location,
        linkedin: profile.linkedinUrl,
        github: profile.githubUrl,
        total_experience: profile.totalExperience,
        skills: profile.skills,
        experience: profile.experience,
        education: profile.education,
        projects: profile.projects,
        certifications: profile.certifications
      });
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save profile', error);
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (skillInput.trim()) {
      const updatedSkills = processSkillsInput(skillInput, profile.skills);
      setProfile({ ...profile, skills: updatedSkills });
      setSkillInput('');
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await API.post('/profile/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfile({ ...profile, resumeUrl: res.data.url });
    } catch (err) {
      console.error(err);
    }
  };

  const handleResumeDelete = async () => {
    try {
      await API.delete('/profile/resume');
      setProfile({ ...profile, resumeUrl: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleArrayChange = (field: string, index: number, key: string, value: any) => {
    const updated = [...profile[field]];
    updated[index] = { ...updated[index], [key]: value };
    setProfile({ ...profile, [field]: updated });
  };

  const removeArrayItem = (field: string, index: number) => {
    const updated = [...profile[field]];
    updated.splice(index, 1);
    setProfile({ ...profile, [field]: updated });
  };

  const addArrayItem = (field: string, template: any) => {
    setProfile({ ...profile, [field]: [...profile[field], template] });
    setExpandedSection(field);
  };

  if (isMobileApp()) {
    return (
      <MobileProfile
        user={user}
        profile={profile}
        setProfile={setProfile}
        loading={loading}
        saving={saving}
        saved={saved}
        errors={errors}
        handleSave={handleSave}
        skillInput={skillInput}
        setSkillInput={setSkillInput}
        addSkill={addSkill}
        handleResumeUpload={handleResumeUpload}
        handleResumeDelete={handleResumeDelete}
        handleArrayChange={handleArrayChange}
        removeArrayItem={removeArrayItem}
        addArrayItem={addArrayItem}
        expandedSection={expandedSection}
        setExpandedSection={setExpandedSection}
      />
    );
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-2">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">Profile Canvas</h1>
          <p className="text-xs text-text-muted font-medium">Control how AI represents your professional identity.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "btn-primary px-8 h-12 min-w-[170px] flex items-center justify-center gap-2.5 text-xs font-bold uppercase tracking-wider",
            saved && "bg-success hover:bg-success border-success"
          )}
        >
          {saving ? (
            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : saved ? (
            <><CheckCircle className="w-5 h-5" /> Saved Successfully</>
          ) : (
            <><Save className="w-4 h-4" /> Save Changes</>
          )}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="card p-6 bg-white border border-border shadow-sm flex flex-col items-center text-center group">
            <div className="relative mb-5">
              <div className="w-20 h-20 rounded-2xl bg-bg-secondary border border-border flex items-center justify-center text-2xl font-extrabold text-primary shadow-sm group-hover:scale-105 transition-transform duration-500">
                {profile.firstName?.[0] || 'U'}{profile.lastName?.[0] || ''}
              </div>
            </div>
            <h3 className="text-lg font-bold text-text-primary mb-0.5">
              {profile.firstName} {profile.lastName}
            </h3>
            <p className="text-[10px] font-semibold text-text-muted">{profile.email}</p>
            <div className="mt-6 flex flex-col items-center gap-2 w-full">
               <span className={cn(
                 "badge px-4 py-1.5 font-bold text-[10px] tracking-wider uppercase flex items-center gap-1.5",
                 user?.hasGroqKey ? "badge-green" : "badge-amber"
               )}>
                 {user?.hasGroqKey ? "🔑 GROQ Key Active" : "⚠️ No GROQ Key"}
               </span>
               {!user?.hasGroqKey && (
                 <button onClick={() => navigate('/settings')} className="w-full mt-3 text-[10px] font-bold text-amber-600 hover:text-amber-700 border border-amber-200 rounded-xl py-2.5 hover:bg-amber-50 transition-all uppercase tracking-widest">
                   Add GROQ Key →
                 </button>
               )}
            </div>
          </div>

          <div className="card p-5 bg-gray-50/50 border border-border border-dashed shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Master Resume</h4>
              <FileText className="w-3.5 h-3.5 text-text-placeholder" />
            </div>
            {profile.resumeUrl ? (
              <div className="flex items-center gap-3 p-3 bg-white border border-border rounded-xl shadow-sm group hover:border-primary/50 transition-colors">
                <a 
                  href={`${API.defaults.baseURL?.replace(/\/$/, '')}/${profile.resumeUrl}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg bg-bg-secondary border border-border text-primary flex items-center justify-center shrink-0 hover:bg-primary hover:text-white transition-colors"
                >
                   <FileText className="w-3.5 h-3.5" />
                </a>
                <div className="flex-1 min-w-0">
                   <a 
                     href={`${API.defaults.baseURL?.replace(/\/$/, '')}/${profile.resumeUrl}`} 
                     target="_blank" 
                     rel="noopener noreferrer"
                     className="text-xs font-bold text-text-primary hover:text-primary truncate block transition-colors"
                     title="Click to view or download"
                   >
                     {profile.resumeUrl.split('_').slice(1).join('_') || 'Uploaded Resume.pdf'}
                   </a>
                   <p className="text-[9px] font-semibold text-success uppercase mt-0.5">Active</p>
                </div>
                <button onClick={handleResumeDelete} className="p-1.5 text-text-placeholder hover:text-error transition-colors shrink-0" title="Delete Resume">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <label className="w-full py-6 flex flex-col items-center justify-center border-2 border-border border-dashed bg-white rounded-xl hover:border-primary/50 hover:bg-bg-secondary transition-all group cursor-pointer">
                  <Upload className="w-5 h-5 mb-1.5 text-text-placeholder group-hover:text-primary transition-colors" />
                  <span className="text-[10px] font-bold text-text-muted group-hover:text-primary transition-colors uppercase">Upload PDF</span>
                  <input type="file" hidden accept=".pdf,.doc,.docx" onChange={handleResumeUpload} />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <section className="card p-6 bg-white border border-border shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-bg-secondary text-primary border border-border rounded-lg flex items-center justify-center"><User className="w-4.5 h-4.5" /></div>
              <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Identity Details</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-1.5" id="input-firstName">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">First Name <span className="text-red-500">*</span></label>
                <input type="text" value={profile.firstName} onChange={e => setProfile({...profile, firstName: e.target.value})} className={cn("input h-10 text-xs shadow-none", errors.firstName && "border-red-500 focus:ring-red-500/20")} />
                {errors.firstName && <p className="text-[10px] text-red-500">{errors.firstName}</p>}
              </div>
              <div className="space-y-1.5" id="input-lastName">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Last Name <span className="text-red-500">*</span></label>
                <input type="text" value={profile.lastName} onChange={e => setProfile({...profile, lastName: e.target.value})} className={cn("input h-10 text-xs shadow-none", errors.lastName && "border-red-500 focus:ring-red-500/20")} />
                {errors.lastName && <p className="text-[10px] text-red-500">{errors.lastName}</p>}
              </div>
              <div className="space-y-1.5" id="input-phone">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Contact Phone <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                  <input type="tel" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} className={cn("input pl-9 h-10 text-xs shadow-none", errors.phone && "border-red-500 focus:ring-red-500/20")} />
                </div>
                {errors.phone && <p className="text-[10px] text-red-500">{errors.phone}</p>}
              </div>
              <div className="space-y-1.5" id="input-location">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Location Axis <span className="text-red-500">*</span></label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                  <input type="text" value={profile.location} onChange={e => setProfile({...profile, location: e.target.value})} className={cn("input pl-9 h-10 text-xs shadow-none", errors.location && "border-red-500 focus:ring-red-500/20")} />
                </div>
                {errors.location && <p className="text-[10px] text-red-500">{errors.location}</p>}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Total Experience</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                  <input type="text" value={profile.totalExperience} onChange={e => setProfile({...profile, totalExperience: e.target.value})} className="input pl-9 h-10 text-xs shadow-none" placeholder="e.g. 5 Years" />
                </div>
              </div>
            </div>
          </section>

          <section className="card p-6 bg-white border border-border shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-bg-secondary text-indigo-600 border border-border rounded-lg flex items-center justify-center"><Globe className="w-4.5 h-4.5" /></div>
              <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Network Connectors</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-1.5" id="input-linkedinUrl">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">LinkedIn URL</label>
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                  <input type="url" value={profile.linkedinUrl} onChange={e => setProfile({...profile, linkedinUrl: e.target.value})} className={cn("input pl-9 h-10 text-xs shadow-none", errors.linkedinUrl && "border-red-500 focus:ring-red-500/20")} />
                </div>
                {errors.linkedinUrl && <p className="text-[10px] text-red-500">{errors.linkedinUrl}</p>}
              </div>
              <div className="space-y-1.5" id="input-githubUrl">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">GitHub URL</label>
                <div className="relative">
                  <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                  <input type="url" value={profile.githubUrl} onChange={e => setProfile({...profile, githubUrl: e.target.value})} className={cn("input pl-9 h-10 text-xs shadow-none", errors.githubUrl && "border-red-500 focus:ring-red-500/20")} />
                </div>
                {errors.githubUrl && <p className="text-[10px] text-red-500">{errors.githubUrl}</p>}
              </div>
            </div>
          </section>

          <section className="card p-6 bg-white border border-border shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-bg-secondary text-amber-600 border border-border rounded-lg flex items-center justify-center"><Briefcase className="w-4.5 h-4.5" /></div>
              <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Core Competencies</h3>
            </div>
            <div className="space-y-5" id="input-skills">
              <div className="flex gap-2">
                <input type="text" className={cn("input h-10 text-xs shadow-none", errors.skills && profile.skills.length === 0 && "border-red-500 focus:ring-red-500/20")} placeholder="e.g. React, Python, Node.js (comma separated)" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSkill()} />
                <button onClick={addSkill} className="w-10 h-10 bg-text-primary text-white rounded-lg flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-all shadow-md group">
                  <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                </button>
              </div>
              {errors.skills && profile.skills.length === 0 && <p className="text-[10px] text-red-500 -mt-3">{errors.skills}</p>}
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill: string) => (
                  <div key={skill} className="bg-bg-secondary border border-border text-text-primary h-8 px-3 rounded-lg flex items-center gap-2 group/skill hover:border-primary/50 transition-all cursor-default">
                    <span className="text-[10px] font-bold uppercase tracking-wider">{skill}</span>
                    <button onClick={() => setProfile({...profile, skills: profile.skills.filter((s: string) => s !== skill)})} className="text-text-placeholder hover:text-error transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {profile.skills.length === 0 && <p className="text-xs text-text-muted italic py-1">No skills added yet.</p>}
              </div>
            </div>
          </section>

          <section className="card bg-white border border-border shadow-sm overflow-hidden">
             <div className="p-6 border-b border-border bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
               <div className="flex items-center gap-3">
                 <div className="w-9 h-9 bg-white text-text-primary border border-border rounded-lg flex items-center justify-center"><FileText className="w-4 h-4" /></div>
                 <div>
                   <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Artifact History</h3>
                   <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mt-0.5">Manage Experience, Education, Projects & Certs</p>
                 </div>
               </div>
             </div>
             
             <div className="divide-y divide-border">
                {/* EXPERIENCE */}
                <div>
                  <button onClick={() => setExpandedSection(expandedSection === 'experience' ? null : 'experience')} className="w-full p-4 flex items-center justify-between bg-white hover:bg-bg-secondary transition-colors text-left">
                    <div className="flex items-center gap-3">
                      <Briefcase className="w-4 h-4 text-primary" />
                      <span className="text-sm font-bold text-text-primary uppercase tracking-wider">Experience ({profile.experience.length})</span>
                    </div>
                    {expandedSection === 'experience' ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'experience' && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="p-4 bg-gray-50/50 space-y-4">
                          {profile.experience.map((exp: any, i: number) => {
                            const start = parseDate(exp.start_date || '');
                            const end = parseDate(exp.end_date || '');
                            return (
                            <div key={i} className="p-4 bg-white border border-border rounded-xl space-y-4 shadow-sm relative group">
                              <button onClick={() => removeArrayItem('experience', i)} className="absolute top-3 right-3 text-text-placeholder hover:text-error opacity-0 group-hover:opacity-100 transition-opacity">
                                <X className="w-4 h-4" />
                              </button>
                              <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5" id={`input-exp-${i}-role`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Role / Title <span className="text-red-500">*</span></label>
                                  <input type="text" value={exp.role || ''} onChange={e => handleArrayChange('experience', i, 'role', e.target.value)} className={cn("input h-9 text-xs", errors[`exp-${i}-role`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`exp-${i}-role`] && <p className="text-[10px] text-red-500">{errors[`exp-${i}-role`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-exp-${i}-company`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Company <span className="text-red-500">*</span></label>
                                  <input type="text" value={exp.company || ''} onChange={e => handleArrayChange('experience', i, 'company', e.target.value)} className={cn("input h-9 text-xs", errors[`exp-${i}-company`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`exp-${i}-company`] && <p className="text-[10px] text-red-500">{errors[`exp-${i}-company`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-exp-${i}-startDate`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Start Date <span className="text-red-500">*</span></label>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div className="relative">
                                      <select value={start.month} onChange={e => handleArrayChange('experience', i, 'start_date', `${start.year || ''}-${e.target.value}`)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`exp-${i}-startDate`] && "border-red-500")}>
                                        <option value="" disabled>Month</option>
                                        {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                      </select>
                                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                    </div>
                                    <div className="relative">
                                      <select value={start.year} onChange={e => handleArrayChange('experience', i, 'start_date', `${e.target.value}-${start.month || ''}`)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`exp-${i}-startDate`] && "border-red-500")}>
                                        <option value="" disabled>Year</option>
                                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                      </select>
                                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                    </div>
                                  </div>
                                  {errors[`exp-${i}-startDate`] && <p className="text-[10px] text-red-500">{errors[`exp-${i}-startDate`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-exp-${i}-endDate`}>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">End Date <span className="text-red-500">*</span></label>
                                    <label className="flex items-center gap-1.5 cursor-pointer bg-gray-50 px-2 py-1 rounded-md border border-border hover:bg-gray-100 transition-colors">
                                      <input type="checkbox" checked={end.isPresent} onChange={e => handleArrayChange('experience', i, 'end_date', e.target.checked ? 'Present' : '')} className="w-3 h-3 text-primary border-border rounded focus:ring-primary/20 cursor-pointer" />
                                      <span className="text-[9px] font-bold uppercase tracking-wider text-text-muted cursor-pointer">Present</span>
                                    </label>
                                  </div>
                                  <div className={cn("grid grid-cols-2 gap-3 transition-opacity duration-200", end.isPresent && "opacity-40 pointer-events-none")}>
                                    <div className="relative">
                                      <select disabled={end.isPresent} value={end.month} onChange={e => handleArrayChange('experience', i, 'end_date', `${end.year || ''}-${e.target.value}`)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`exp-${i}-endDate`] && "border-red-500")}>
                                        <option value="" disabled>Month</option>
                                        {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                      </select>
                                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                    </div>
                                    <div className="relative">
                                      <select disabled={end.isPresent} value={end.year} onChange={e => handleArrayChange('experience', i, 'end_date', `${e.target.value}-${end.month || ''}`)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`exp-${i}-endDate`] && "border-red-500")}>
                                        <option value="" disabled>Year</option>
                                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                      </select>
                                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                    </div>
                                  </div>
                                  {errors[`exp-${i}-endDate`] && <p className="text-[10px] text-red-500">{errors[`exp-${i}-endDate`]}</p>}
                                </div>
                                <div className="space-y-1.5 sm:col-span-2" id={`input-exp-${i}-description`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Description <span className="text-red-500">*</span></label>
                                  <textarea value={exp.description || ''} onChange={e => handleArrayChange('experience', i, 'description', e.target.value)} className={cn("input min-h-[80px] text-xs py-2", errors[`exp-${i}-description`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`exp-${i}-description`] && <p className="text-[10px] text-red-500">{errors[`exp-${i}-description`]}</p>}
                                </div>
                              </div>
                            </div>
                            );
                          })}
                          <button onClick={() => addArrayItem('experience', { role: '', company: '', start_date: '', end_date: '', description: '' })} className="w-full py-3 flex items-center justify-center gap-2 border border-border border-dashed rounded-xl text-text-muted hover:text-primary hover:border-primary hover:bg-primary/5 transition-colors text-xs font-bold uppercase tracking-wider">
                            <Plus className="w-4 h-4" /> Add Experience
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* EDUCATION */}
                <div>
                  <button onClick={() => setExpandedSection(expandedSection === 'education' ? null : 'education')} className="w-full p-4 flex items-center justify-between bg-white hover:bg-bg-secondary transition-colors text-left">
                    <div className="flex items-center gap-3">
                      <GraduationCap className="w-4 h-4 text-emerald-500" />
                      <span className="text-sm font-bold text-text-primary uppercase tracking-wider">Education ({profile.education.length})</span>
                    </div>
                    {expandedSection === 'education' ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'education' && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="p-4 bg-gray-50/50 space-y-4">
                          {profile.education.map((edu: any, i: number) => (
                            <div key={i} className="p-4 bg-white border border-border rounded-xl space-y-4 shadow-sm relative group">
                              <button onClick={() => removeArrayItem('education', i)} className="absolute top-3 right-3 text-text-placeholder hover:text-error opacity-0 group-hover:opacity-100 transition-opacity">
                                <X className="w-4 h-4" />
                              </button>
                              <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5 sm:col-span-2" id={`input-edu-${i}-college`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Institution <span className="text-red-500">*</span></label>
                                  <input type="text" value={edu.college || ''} onChange={e => handleArrayChange('education', i, 'college', e.target.value)} className={cn("input h-9 text-xs", errors[`edu-${i}-college`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`edu-${i}-college`] && <p className="text-[10px] text-red-500">{errors[`edu-${i}-college`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-edu-${i}-degree`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Degree <span className="text-red-500">*</span></label>
                                  <input type="text" value={edu.degree || ''} onChange={e => handleArrayChange('education', i, 'degree', e.target.value)} className={cn("input h-9 text-xs", errors[`edu-${i}-degree`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`edu-${i}-degree`] && <p className="text-[10px] text-red-500">{errors[`edu-${i}-degree`]}</p>}
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">GPA</label>
                                  <input type="text" value={edu.gpa || ''} onChange={e => handleArrayChange('education', i, 'gpa', e.target.value)} className="input h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5" id={`input-edu-${i}-startYear`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Start Year <span className="text-red-500">*</span></label>
                                  <div className="relative">
                                    <select value={edu.start_year || ''} onChange={e => handleArrayChange('education', i, 'start_year', e.target.value)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`edu-${i}-startYear`] && "border-red-500")}>
                                      <option value="" disabled>Year</option>
                                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                  </div>
                                  {errors[`edu-${i}-startYear`] && <p className="text-[10px] text-red-500">{errors[`edu-${i}-startYear`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-edu-${i}-endYear`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">End Year <span className="text-red-500">*</span></label>
                                  <div className="relative">
                                    <select value={edu.end_year || ''} onChange={e => handleArrayChange('education', i, 'end_year', e.target.value)} className={cn("input h-9 py-0 pl-3 pr-8 text-xs bg-white appearance-none cursor-pointer", errors[`edu-${i}-endYear`] && "border-red-500")}>
                                      <option value="" disabled>Year</option>
                                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                  </div>
                                  {errors[`edu-${i}-endYear`] && <p className="text-[10px] text-red-500">{errors[`edu-${i}-endYear`]}</p>}
                                </div>
                              </div>
                            </div>
                          ))}
                          <button onClick={() => addArrayItem('education', { college: '', degree: '', gpa: '', start_year: '', end_year: '' })} className="w-full py-3 flex items-center justify-center gap-2 border border-border border-dashed rounded-xl text-text-muted hover:text-emerald-500 hover:border-emerald-500 hover:bg-emerald-500/5 transition-colors text-xs font-bold uppercase tracking-wider">
                            <Plus className="w-4 h-4" /> Add Education
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* PROJECTS */}
                <div>
                  <button onClick={() => setExpandedSection(expandedSection === 'projects' ? null : 'projects')} className="w-full p-4 flex items-center justify-between bg-white hover:bg-bg-secondary transition-colors text-left">
                    <div className="flex items-center gap-3">
                      <Code className="w-4 h-4 text-indigo-500" />
                      <span className="text-sm font-bold text-text-primary uppercase tracking-wider">Projects ({profile.projects.length})</span>
                    </div>
                    {expandedSection === 'projects' ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'projects' && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="p-4 bg-gray-50/50 space-y-4">
                          {profile.projects.map((proj: any, i: number) => (
                            <div key={i} className="p-4 bg-white border border-border rounded-xl space-y-4 shadow-sm relative group">
                              <button onClick={() => removeArrayItem('projects', i)} className="absolute top-3 right-3 text-text-placeholder hover:text-error opacity-0 group-hover:opacity-100 transition-opacity">
                                <X className="w-4 h-4" />
                              </button>
                              <div className="space-y-4">
                                <div className="space-y-1.5" id={`input-proj-${i}-name`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Project Name <span className="text-red-500">*</span></label>
                                  <input type="text" value={proj.name || ''} onChange={e => handleArrayChange('projects', i, 'name', e.target.value)} className={cn("input h-9 text-xs", errors[`proj-${i}-name`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`proj-${i}-name`] && <p className="text-[10px] text-red-500">{errors[`proj-${i}-name`]}</p>}
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Technologies (comma separated)</label>
                                  <input type="text" value={proj.tech || ''} onChange={e => handleArrayChange('projects', i, 'tech', e.target.value)} className="input h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5" id={`input-proj-${i}-description`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Description <span className="text-red-500">*</span></label>
                                  <textarea value={proj.description || ''} onChange={e => handleArrayChange('projects', i, 'description', e.target.value)} className={cn("input min-h-[80px] text-xs py-2", errors[`proj-${i}-description`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`proj-${i}-description`] && <p className="text-[10px] text-red-500">{errors[`proj-${i}-description`]}</p>}
                                </div>
                              </div>
                            </div>
                          ))}
                          <button onClick={() => addArrayItem('projects', { name: '', tech: '', description: '' })} className="w-full py-3 flex items-center justify-center gap-2 border border-border border-dashed rounded-xl text-text-muted hover:text-indigo-500 hover:border-indigo-500 hover:bg-indigo-500/5 transition-colors text-xs font-bold uppercase tracking-wider">
                            <Plus className="w-4 h-4" /> Add Project
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* CERTIFICATIONS */}
                <div>
                  <button onClick={() => setExpandedSection(expandedSection === 'certifications' ? null : 'certifications')} className="w-full p-4 flex items-center justify-between bg-white hover:bg-bg-secondary transition-colors text-left">
                    <div className="flex items-center gap-3">
                      <Award className="w-4 h-4 text-amber-500" />
                      <span className="text-sm font-bold text-text-primary uppercase tracking-wider">Certifications ({profile.certifications.length})</span>
                    </div>
                    {expandedSection === 'certifications' ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'certifications' && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="p-4 bg-gray-50/50 space-y-4">
                          {profile.certifications.map((cert: any, i: number) => (
                            <div key={i} className="p-4 bg-white border border-border rounded-xl space-y-4 shadow-sm relative group flex flex-col sm:flex-row sm:items-center gap-4">
                              <div className="flex-1 grid sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5" id={`input-cert-${i}-name`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Certification Name <span className="text-red-500">*</span></label>
                                  <input type="text" value={cert.name || ''} onChange={e => handleArrayChange('certifications', i, 'name', e.target.value)} className={cn("input h-9 text-xs", errors[`cert-${i}-name`] && "border-red-500 focus:ring-red-500/20")} />
                                  {errors[`cert-${i}-name`] && <p className="text-[10px] text-red-500">{errors[`cert-${i}-name`]}</p>}
                                </div>
                                <div className="space-y-1.5" id={`input-cert-${i}-year`}>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Year <span className="text-red-500">*</span></label>
                                  <div className="relative">
                                    <select value={cert.year || ''} onChange={e => handleArrayChange('certifications', i, 'year', e.target.value)} className={cn("input h-9 text-xs bg-white appearance-none pr-8 cursor-pointer", errors[`cert-${i}-year`] && "border-red-500")}>
                                      <option value="" disabled>Year</option>
                                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
                                  </div>
                                  {errors[`cert-${i}-year`] && <p className="text-[10px] text-red-500">{errors[`cert-${i}-year`]}</p>}
                                </div>
                              </div>
                              <button onClick={() => removeArrayItem('certifications', i)} className="absolute sm:relative top-3 sm:top-0 right-3 sm:right-0 text-text-placeholder hover:text-error transition-colors sm:mt-5 shrink-0">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                          <button onClick={() => addArrayItem('certifications', { name: '', year: '' })} className="w-full py-3 flex items-center justify-center gap-2 border border-border border-dashed rounded-xl text-text-muted hover:text-amber-500 hover:border-amber-500 hover:bg-amber-500/5 transition-colors text-xs font-bold uppercase tracking-wider">
                            <Plus className="w-4 h-4" /> Add Certification
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
             </div>
          </section>
        </div>
      </div>
    </div>
  );
}

