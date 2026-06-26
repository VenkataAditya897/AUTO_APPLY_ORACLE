import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  Check,
  ArrowRight,
  ArrowLeft,
  Plus,
  X,
  Upload,
  Briefcase,
  GraduationCap,
  Link as LinkIcon,
  Globe,
  MapPin,
  Phone,
  Github,
  Linkedin,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import API from "@/services/api";
import { motion, AnimatePresence } from "motion/react";
import { cn, processSkillsInput } from "@/lib/utils";

const YEARS = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() + 10 - i);

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    location: "",

    linkedinUrl: "",
    githubUrl: "",

    skills: [] as string[],

    experiences: [] as any[],

    education: [] as any[],

    projects: [] as any[],

    certifications: [] as any[],

    resumeFile: null as File | null,
  });

  const [skillInput, setSkillInput] = useState("");

  const addSkill = (e?: any) => {
    if (e) e.preventDefault();
    if (skillInput.trim()) {
      const updatedSkills = processSkillsInput(skillInput, formData.skills);
      setFormData((prev) => ({
        ...prev,
        skills: updatedSkills,
      }));
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };
  const validateStep = () => {
    // STEP 1
    if (step === 1) {
      if (!formData.firstName.trim()) {
        alert("First name required");
        return false;
      }

      if (!formData.lastName.trim()) {
        alert("Last name required");
        return false;
      }

      if (!formData.phone.trim()) {
        alert("Phone required");
        return false;
      }

      if (!/^\d+$/.test(formData.phone.trim())) {
        alert("Phone number must contain only digits");
        return false;
      }

      if (!formData.location.trim()) {
        alert("Location required");
        return false;
      }

      if (formData.linkedinUrl.trim() && !/^(https?:\/\/)?(www\.)?linkedin\.com\/.*$/.test(formData.linkedinUrl.trim())) {
        alert("Please enter a valid LinkedIn URL");
        return false;
      }

      if (formData.githubUrl.trim() && !/^(https?:\/\/)?(www\.)?github\.com\/.*$/.test(formData.githubUrl.trim())) {
        alert("Please enter a valid GitHub URL");
        return false;
      }
    }

    // STEP 2
    if (step === 2) {
      if (formData.skills.length === 0) {
        alert("Add at least one skill");
        return false;
      }
    }

    // STEP 3
    if (step === 3) {
      for (let i = 0; i < formData.experiences.length; i++) {
        const exp = formData.experiences[i];
        if (!exp.company?.trim()) { alert(`Please enter the Company for experience entry ${i + 1}`); return false; }
        if (!exp.role?.trim()) { alert(`Please enter the Role for experience entry ${i + 1}`); return false; }
        if (!exp.start_date?.trim()) { alert(`Please enter the Start Date for experience entry ${i + 1}`); return false; }
        if (!exp.end_date?.trim()) { alert(`Please enter the End Date (or check "Present") for experience entry ${i + 1}`); return false; }
        if (!exp.description?.trim()) { alert(`Please enter a Description for experience entry ${i + 1}`); return false; }
      }
    }

    // STEP 4
    if (step === 4) {
      if (formData.education.length === 0) {
        alert("Add at least one education entry");
        return false;
      }
      for (const edu of formData.education) {
        if (!edu.college.trim() || !edu.degree.trim() || !edu.gpa.trim() || !edu.start_year.trim() || !edu.end_year.trim()) {
          alert("Please fill all fields for all education entries");
          return false;
        }
      }
    }

    // STEP 5
    if (step === 5) {
      for (const proj of formData.projects) {
        if (!proj.name.trim() || !proj.description.trim() || !proj.tech.trim()) {
          alert("Please fill all fields for all project entries");
          return false;
        }
      }
    }

    // STEP 6
    if (step === 6) {
      for (const cert of formData.certifications) {
        if (!cert.name.trim() || !cert.year.trim()) {
          alert("Please fill all fields for all certification entries");
          return false;
        }
      }
    }

    // STEP 7
    if (step === 7) {
      if (!formData.resumeFile) {
        alert("Upload resume");
        return false;
      }
    }

    return true;
  };

  const nextStep = () => {
    const valid = validateStep();

    if (!valid) return;

    setStep((prev) => Math.min(prev + 1, 7));
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  const handleFinish = async () => {
    setLoading(true);

    try {
      // PROFILE
      await API.post("/profile/", {
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: formData.phone,
        location: formData.location,
        linkedin: formData.linkedinUrl,
        github: formData.githubUrl,
      });

      // SKILLS
      for (const skill of formData.skills) {
        await API.post("/profile/skills", {
          name: skill,
        });
      }

      // EXPERIENCE
      for (const exp of formData.experiences) {
        await API.post("/profile/experience", {
          company: exp.company,
          role: exp.role,
          start_date: exp.start_date,
          end_date: exp.end_date,
          description: exp.description,
        });
      }

      // EDUCATION
      for (const edu of formData.education) {
        await API.post("/profile/education", {
          college: edu.college,
          degree: edu.degree,
          gpa: edu.gpa,
          start_year: edu.start_year,
          end_year: edu.end_year,
        });
      }

      // PROJECTS
      for (const project of formData.projects) {
        await API.post("/profile/projects", {
          name: project.name,
          description: project.description,
          tech: project.tech,
        });
      }

      // CERTIFICATIONS
      for (const cert of formData.certifications) {
        await API.post("/profile/certifications", {
          name: cert.name,
          year: cert.year,
        });
      }

      // RESUME
      if (formData.resumeFile) {
        const data = new FormData();

        data.append("file", formData.resumeFile);

        await API.post("/profile/upload-resume", data, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      await refreshUser();

      navigate("/dashboard");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const progress = ((step - 1) / 6) * 100;

  return (
    <div className="min-h-screen bg-bg-secondary flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate("/")}
          >
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Send className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-lg text-text-primary tracking-tight">
              AutoApply AI
            </span>
          </div>
          <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
            Step {step} of 7
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 -translate-y-1/2 rounded-full" />
          <div
            className="absolute top-1/2 left-0 h-1 bg-primary transition-all duration-500 rounded-full -translate-y-1/2"
            style={{ width: `${progress}%` }}
          />

          <div className="relative flex justify-between">
            {[1, 2, 3, 4, 5, 6, 7].map((s) => (
              <div
                key={s}
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 text-xs font-bold",
                  step > s
                    ? "bg-primary border-primary text-white"
                    : step === s
                      ? "bg-white border-primary text-primary shadow-lg scale-110"
                      : "bg-white border-gray-200 text-text-placeholder",
                )}
              >
                {step > s ? <Check className="w-4 h-4" /> : s}
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="card p-6 md:p-8 mb-4 bg-white shadow-lg"
          >
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1">
                    Basic Information
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    Tell us who you are and how to reach you.
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="input h-10 text-xs"
                      value={formData.firstName}
                      onChange={(e) =>
                        setFormData({ ...formData, firstName: e.target.value })
                      }
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      Last Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="input h-10 text-xs"
                      value={formData.lastName}
                      onChange={(e) =>
                        setFormData({ ...formData, lastName: e.target.value })
                      }
                      placeholder="Doe"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                      <input
                        type="tel"
                        className="input pl-9 h-10 text-xs"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="1234567890"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      Location <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                      <input
                        type="text"
                        className="input pl-9 h-10 text-xs"
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        placeholder="San Francisco, CA"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      LinkedIn Profile
                    </label>
                    <div className="relative">
                      <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                      <input
                        type="url"
                        className="input pl-9 h-10 text-xs"
                        value={formData.linkedinUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            linkedinUrl: e.target.value,
                          })
                        }
                        placeholder="linkedin.com/in/username"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      GitHub Portfolio
                    </label>
                    <div className="relative">
                      <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
                      <input
                        type="url"
                        className="input pl-9 h-10 text-xs"
                        value={formData.githubUrl}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            githubUrl: e.target.value,
                          })
                        }
                        placeholder="github.com/username"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Your Skills
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    Add skills to help AI tailor your applications.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
                      Add Skill <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="input h-10 text-xs"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addSkill(e)}
                        placeholder="e.g. React, TypeScript, Python (comma separated)"
                      />
                      <button
                        onClick={addSkill}
                        className="btn-primary px-4 h-10 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-bg-secondary rounded-xl p-4 min-h-[140px] border border-border border-dashed">
                    {formData.skills.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-text-placeholder py-8">
                        <Zap className="w-8 h-8 mb-2 opacity-20" />
                        <p className="text-sm">No skills added yet</p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {formData.skills.map((skill) => (
                          <span
                            key={skill}
                            className="badge badge-blue px-3 py-1.5 flex items-center gap-2 group"
                          >
                            {skill}
                            <button
                              onClick={() => removeSkill(skill)}
                              className="text-primary/50 hover:text-primary"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Experience
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    List roles to optimize application content.
                  </p>
                </div>

                <div className="space-y-3">
                  {formData.experiences.map((exp, i) => (
                    <div key={i} className="border rounded-xl p-4 space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Company *"
                          className="input"
                          value={exp.company}
                          onChange={(e) => {
                            const updated = [...formData.experiences];

                            updated[i].company = e.target.value;

                            setFormData({
                              ...formData,
                              experiences: updated,
                            });
                          }}
                        />

                        <input
                          type="text"
                          placeholder="Role *"
                          className="input"
                          value={exp.role}
                          onChange={(e) => {
                            const updated = [...formData.experiences];

                            updated[i].role = e.target.value;

                            setFormData({
                              ...formData,
                              experiences: updated,
                            });
                          }}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4 items-start">
                        <input
                          type="month"
                          className="input"
                          value={exp.start_date}
                          onChange={(e) => {
                            const updated = [...formData.experiences];

                            updated[i].start_date = e.target.value;

                            setFormData({
                              ...formData,
                              experiences: updated,
                            });
                          }}
                        />

                        <div className="flex flex-col gap-2">
                          <input
                            type="month"
                            className="input"
                            value={exp.end_date === "Present" ? "" : exp.end_date}
                            disabled={exp.end_date === "Present"}
                            onChange={(e) => {
                              const updated = [...formData.experiences];

                              updated[i].end_date = e.target.value;

                              setFormData({
                                ...formData,
                                experiences: updated,
                              });
                            }}
                          />
                          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="rounded border-border text-primary focus:ring-primary"
                              checked={exp.end_date === "Present"}
                              onChange={(e) => {
                                const updated = [...formData.experiences];
                                updated[i].end_date = e.target.checked ? "Present" : "";
                                setFormData({
                                  ...formData,
                                  experiences: updated,
                                });
                              }}
                            />
                            I currently work here
                          </label>
                        </div>
                      </div>

                      <textarea
                        placeholder="Description *"
                        className="input h-28 w-full"
                        value={exp.description}
                        onChange={(e) => {
                          const updated = [...formData.experiences];

                          updated[i].description = e.target.value;

                          setFormData({
                            ...formData,
                            experiences: updated,
                          });
                        }}
                      />

                      <button
                        onClick={() => {
                          const updated = formData.experiences.filter(
                            (_, idx) => idx !== i,
                          );

                          setFormData({
                            ...formData,
                            experiences: updated,
                          });
                        }}
                        className="text-red-500 text-sm"
                      >
                        Remove Experience
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        experiences: [
                          ...prev.experiences,
                          {
                            company: "",
                            role: "",
                            start_date: "",
                            end_date: "",
                            description: "",
                          },
                        ],
                      }))
                    }
                    className="w-full py-3 border-2 border-dashed border-border rounded-xl text-[10px] font-bold text-text-muted uppercase tracking-wider hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Work Experience
                  </button>
                </div>
              </div>
            )}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Education
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    List your educational background.
                  </p>
                </div>

                <div className="space-y-3">
                  {formData.education.map((edu, i) => (
                    <div key={i} className="border rounded-xl p-4 space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="College / University *"
                          className="input"
                          value={edu.college}
                          onChange={(e) => {
                            const updated = [...formData.education];
                            updated[i].college = e.target.value;
                            setFormData({ ...formData, education: updated });
                          }}
                        />

                        <input
                          type="text"
                          placeholder="Degree *"
                          className="input"
                          value={edu.degree}
                          onChange={(e) => {
                            const updated = [...formData.education];
                            updated[i].degree = e.target.value;
                            setFormData({ ...formData, education: updated });
                          }}
                        />
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        <input
                          type="text"
                          placeholder="GPA *"
                          className="input"
                          value={edu.gpa}
                          onChange={(e) => {
                            const updated = [...formData.education];
                            updated[i].gpa = e.target.value;
                            setFormData({ ...formData, education: updated });
                          }}
                        />

                        <select
                          className="input bg-white text-text-primary"
                          value={edu.start_year}
                          onChange={(e) => {
                            const updated = [...formData.education];
                            updated[i].start_year = e.target.value;
                            setFormData({ ...formData, education: updated });
                          }}
                        >
                          <option value="" disabled>Start Year *</option>
                          {YEARS.map((year) => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>

                        <select
                          className="input bg-white text-text-primary"
                          value={edu.end_year}
                          onChange={(e) => {
                            const updated = [...formData.education];
                            updated[i].end_year = e.target.value;
                            setFormData({ ...formData, education: updated });
                          }}
                        >
                          <option value="" disabled>End Year *</option>
                          {YEARS.map((year) => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() => {
                          const updated = formData.education.filter(
                            (_, idx) => idx !== i,
                          );
                          setFormData({ ...formData, education: updated });
                        }}
                        className="text-red-500 text-sm"
                      >
                        Remove Education
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        education: [
                          ...prev.education,
                          {
                            college: "",
                            degree: "",
                            gpa: "",
                            start_year: "",
                            end_year: "",
                          },
                        ],
                      }))
                    }
                    className="w-full py-3 border-2 border-dashed border-border rounded-xl text-[10px] font-bold text-text-muted uppercase tracking-wider hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Education
                  </button>
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Projects
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    Showcase your notable projects.
                  </p>
                </div>

                <div className="space-y-3">
                  {formData.projects.map((project, i) => (
                    <div key={i} className="border rounded-xl p-4 space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Project Name *"
                          className="input"
                          value={project.name}
                          onChange={(e) => {
                            const updated = [...formData.projects];
                            updated[i].name = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }}
                        />

                        <input
                          type="text"
                          placeholder="Tech Stack (e.g. React, Node.js) *"
                          className="input"
                          value={project.tech}
                          onChange={(e) => {
                            const updated = [...formData.projects];
                            updated[i].tech = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }}
                        />
                      </div>

                      <textarea
                        placeholder="Description *"
                        className="input w-full h-28"
                        value={project.description}
                        onChange={(e) => {
                          const updated = [...formData.projects];
                          updated[i].description = e.target.value;
                          setFormData({ ...formData, projects: updated });
                        }}
                      />

                      <button
                        onClick={() => {
                          const updated = formData.projects.filter(
                            (_, idx) => idx !== i,
                          );
                          setFormData({ ...formData, projects: updated });
                        }}
                        className="text-red-500 text-sm"
                      >
                        Remove Project
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        projects: [
                          ...prev.projects,
                          {
                            name: "",
                            description: "",
                            tech: "",
                          },
                        ],
                      }))
                    }
                    className="w-full py-3 border-2 border-dashed border-border rounded-xl text-[10px] font-bold text-text-muted uppercase tracking-wider hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Project
                  </button>
                </div>
              </div>
            )}
            {step === 6 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Certifications
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    Add any relevant certifications.
                  </p>
                </div>

                <div className="space-y-3">
                  {formData.certifications.map((cert, i) => (
                    <div key={i} className="border rounded-xl p-4 space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Certification Name *"
                          className="input"
                          value={cert.name}
                          onChange={(e) => {
                            const updated = [...formData.certifications];
                            updated[i].name = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }}
                        />

                        <select
                          className="input bg-white text-text-primary"
                          value={cert.year}
                          onChange={(e) => {
                            const updated = [...formData.certifications];
                            updated[i].year = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }}
                        >
                          <option value="" disabled>Year *</option>
                          {YEARS.map((year) => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={() => {
                          const updated = formData.certifications.filter(
                            (_, idx) => idx !== i,
                          );
                          setFormData({ ...formData, certifications: updated });
                        }}
                        className="text-red-500 text-sm"
                      >
                        Remove Certification
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        certifications: [
                          ...prev.certifications,
                          {
                            name: "",
                            year: "",
                          },
                        ],
                      }))
                    }
                    className="w-full py-3 border-2 border-dashed border-border rounded-xl text-[10px] font-bold text-text-muted uppercase tracking-wider hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Certification
                  </button>
                </div>
              </div>
            )}
            {step === 7 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-text-primary mb-1 tracking-tight">
                    Upload Resume <span className="text-red-500">*</span>
                  </h2>
                  <p className="text-xs text-text-muted font-medium">
                    Upload your latest resume for AI-powered applications.
                  </p>
                </div>

                <label
                  htmlFor="resume-upload"
                  className="
        border-2 border-dashed border-border
        rounded-2xl
        p-10
        flex flex-col items-center justify-center
        cursor-pointer
        hover:border-primary
        transition-all
        bg-bg-secondary
      "
                >
                  <Upload className="w-10 h-10 text-primary mb-4" />

                  <h3 className="font-semibold text-lg">Drag & Drop Resume</h3>

                  <p className="text-sm text-text-muted mt-1">
                    PDF or DOCX up to 10MB
                  </p>

                  {formData.resumeFile && (
                    <div className="mt-4 text-sm font-medium text-primary">
                      {formData.resumeFile.name}
                    </div>
                  )}

                  <input
                    id="resume-upload"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        resumeFile: e.target.files?.[0] || null,
                      })
                    }
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
              <button
                onClick={prevStep}
                className={cn(
                  "btn-secondary px-5 h-10 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2",
                  step === 1 && "invisible",
                )}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                onClick={step === 7 ? handleFinish : nextStep}
                disabled={loading}
                className="btn-primary px-6 h-10 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    {step === 7 ? "Complete Setup" : "Next Step"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

