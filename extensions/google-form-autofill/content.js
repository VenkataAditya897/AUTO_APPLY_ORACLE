// Prevent multiple injections
const BASE_URL = "https://autoapply-ai.duckdns.org/google-form-autofill";
if (window.__FORM_AUTOFILL_LOADED__) {
  console.log("⚠️ Already loaded, skipping...");
} else {
  window.__FORM_AUTOFILL_LOADED__ = true;

  console.log("🔥 CONTENT SCRIPT LOADED");

  chrome.runtime.onMessage.addListener(async (msg) => {
    if (msg.action === "FILL_FORM") {
      await handleFill();
    }
  });
}

async function handleFill() {
  console.log("🚀 Autofill started");

  const fields = extractFields();

  console.log("📦 Extracted fields:", fields);

  try {
    const response = await fetch(`${BASE_URL}/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fields,
        profile: {
          name: "Venkata Aditya Gopalapuram",
          email: "venkataaditya897@gmail.com",
          phone: "8978057144",
          location: "Hyderabad",
          linkedin: "https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a",
          github: "https://github.com/VenkataAditya897",
          resume_url: "https://drive.google.com/file/d/1zWe_A_6LVlltKqd-56RAvVknMYIfgDAK/view?usp=sharing",

          education: [
            {
              college: "Sreenidhi Institute of Science and Technology",
              degree: "B.Tech in Computer Science and Engineering",
              gpa: "8.10",
              start_year: "2021",
              end_year: "2025"
            }
          ],

          experience: [
            {
              company: "Tekisho Infotech Pvt Ltd",
              role: "AI Innovation Associate Intern",
              start: "2026-03",
              end: "present",
              description: "Working on Generative AI and Agentic AI systems, exploring multi-agent workflows using CrewAI and LangChain. Assisting in developing end-to-end AI applications, including backend APIs and integrations for real-world use cases. Learning and contributing to RAG pipelines, prompt engineering, and vector database-based solutions."
            },
            {

              company: "Smart Ecom Tech",
              role: "Software Developer AI Intern",
              start: "2025-09",
              end: "2026-01",
              description: "Built AI backend systems, automation pipelines, APIs, Shopify integrations"
            },

          ],
          projects: [
            {
              name: "AutoApply AI – Telegram Job Outreach Agent",
              description: "Built an AI system that monitors Telegram channels, extracts job data, and generates personalized outreach emails using LLMs. Implemented async pipelines with Telethon. Added a Chrome extension to assist in filling job application forms with AI-generated responses under user supervision.",
            },
            {
              name: "Multi-Agent CRM Intake Automation",
              description: "Developed a multi-agent system using LangChain to process emails, PDFs, and structured data for automated CRM workflows and routing.",
            },
            {
              name: "AI E-commerce Automation Pipeline",
              description: "Built a multi-service backend system to generate product content, images, and publish listings to Shopify using AI APIs and automation pipelines.",
            }
          ],

          skills: [
            "Python", "Java", "C++", "JavaScript", "SQL", "HTML", "CSS",
            "FastAPI", "Flask", "React", "Node.js", "Express.js", "Laravel",
            "MySQL", "PostgreSQL", "MongoDB",
            "Docker", "Linux", "Git", "GitHub",
            "RAG", "LangChain", "CrewAI", "Prompt Engineering", "Vector Databases",
            "Pandas", "TensorFlow", "OpenCV",
            "REST APIs", "Microservices", "Automation", "OOP", "DSA"
          ],
          preferences: {
            ctc_lpa: 4,
            expected_lpa: 8,
            stipend_per_month: 50000,
            notice_period: "Immediate",
            relocate: true,
            work_from_office: true
          }


        }
      })
    });

    const data = await response.json();

    console.log("🤖 LLM Response:", data);

    fillFields(data.results);

  } catch (err) {
    console.error("❌ Error calling backend:", err);
  }
}
async function uploadResume(q, fileUrl) {
  try {
    const input = q.querySelector("input[type='file']");
    if (!input) return;

    console.log("📄 Uploading resume...");

    const res = await fetch(fileUrl);
    const blob = await res.blob();

    const file = new File([blob], "resume.pdf", {
      type: "application/pdf"
    });

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);

    input.files = dataTransfer.files;

    input.dispatchEvent(new Event("change", { bubbles: true }));

    console.log("✅ Resume uploaded");

  } catch (err) {
    console.error("❌ Resume upload failed:", err);
  }
}
function extractFields() {
  const questions = document.querySelectorAll("div[role='listitem']");

  return Array.from(questions).map((q, i) => {
    const labelEl = q.querySelector("div[role='heading']");
    const label = labelEl ? labelEl.innerText.trim() : "";

    // TEXT INPUT
    const textInput = q.querySelector("input.whsOnd");

    // TEXTAREA
    const textarea = q.querySelector("textarea");

    // RADIO
    const radios = q.querySelectorAll("div[role='radio']");

    // CHECKBOX
    const checkboxes = q.querySelectorAll("div[role='checkbox']");

    let type = "text";
    let options = [];

    if (textarea) type = "textarea";

    if (radios.length > 0) {
      type = "radio";
      options = Array.from(radios).map(r => {
        return r.innerText.trim() || r.getAttribute("aria-label") || "";
      });
    }

    if (checkboxes.length > 0) {
      type = "checkbox";
      options = Array.from(checkboxes).map(c => c.innerText);
    }

    return {
      id: `field_${i}`,
      label,
      type,
      options
    };
  });
}

function fillFields(results) {
  const questions = document.querySelectorAll("div[role='listitem']");


  results.forEach((res) => {
    const index = parseInt(res.field_id.split("_")[1]);
    const q = questions[index];
    if (!q) return;

    const value = res.value;

    // 📄 FILE UPLOAD (CV)
    const fileInput = q.querySelector("input[type='file']");
    const label = q.innerText.toLowerCase();

    if (
      fileInput &&
      value &&
      (label.includes("cv") ||
        label.includes("resume") ||
        label.includes("upload"))
    ) {
      uploadResume(q, value);
      return;
    }


    // TEXT INPUT
    const input = q.querySelector("input.whsOnd");
    if (input && typeof value === "string") {
      setValue(input, value);
      return;
    }

    // TEXTAREA
    const textarea = q.querySelector("textarea");
    if (textarea && typeof value === "string") {
      setValue(textarea, value);
      return;
    }

    // RADIO
    const radios = q.querySelectorAll("div[role='radio']");

    if (radios.length > 0) {
      const val = value.toLowerCase().trim();

      Array.from(radios).forEach(r => {
        const text =
          (r.innerText || r.getAttribute("aria-label") || "")
            .toLowerCase()
            .trim();

        // 🔥 flexible match
        if (
          text === val ||
          text.includes(val) ||
          val.includes(text)
        ) {
          console.log("✅ Clicking radio:", text);

          // 🔥 click parent container (important for Google Forms)
          r.click();

          // 🔥 ensure event triggers
          r.dispatchEvent(new MouseEvent("click", { bubbles: true }));

          // 🔥 scroll into view (sometimes required)
          r.scrollIntoView({ block: "center" });
        }
      });

      return;
    }

    // CHECKBOX
    const checkboxes = q.querySelectorAll("div[role='checkbox']");
    if (checkboxes.length > 0 && Array.isArray(value)) {
      Array.from(checkboxes).forEach(c => {
        if (value.includes(c.innerText.trim())) {
          c.click();
        }
      });
    }
  });
}

function setValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(
    input.constructor.prototype,
    "value"
  ).set;

  setter.call(input, value);

  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}