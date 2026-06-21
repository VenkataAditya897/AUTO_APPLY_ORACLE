const BASE_URL = "https://autoapply-ai.duckdns.org/autofill";

if (!window.__GENERIC__) {
  window.__GENERIC__ = true;

  window.__LAST_FIELDS__ = [];
  window.__LAST_RESULTS__ = [];

  chrome.runtime.onMessage.addListener(async (msg) => {
    if (msg.action === "FILL_GENERIC") {
      await handleFill();
    }

    if (msg.action === "RETRY_FIELD") {
      await retryField(msg.fieldId, msg.customHint || "");
    }
  });
}

async function handleFill() {
  console.log("🚀 GENERIC START");

  const fields = extractFields();
  console.log("📦 Fields:", fields);

  const res = await fetch(`${BASE_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields,
      profile: getProfile()
    })
  });

  const data = await res.json();

  // 🔥 STORE RESULTS GLOBALLY
  window.__LAST_RESULTS__ = data.results || [];
  window.__LAST_FIELDS__ = fields;

  // 🔥 SEND TO POPUP
  chrome.runtime.sendMessage({
    action: "STORE_RESULTS",
    results: window.__LAST_RESULTS__,
    fields: fields
  });

  fillFields(window.__LAST_RESULTS__, fields);
}

async function retryField(fieldId, customHint) {
  const field = (window.__LAST_FIELDS__ || []).find(f => f.id === fieldId);
  if (!field) return;

  const res = await fetch(`${BASE_URL}/regenerate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      field,
      profile: getProfile(),
      user_hint: customHint
    })
  });

  const data = await res.json();
  const newValue = data.value || "";

  // update only this field in memory
  const idx = (window.__LAST_RESULTS__ || []).findIndex(r => r.field_id === fieldId);
  if (idx >= 0) {
    window.__LAST_RESULTS__[idx].value = newValue;
  } else {
    window.__LAST_RESULTS__.push({
      field_id: fieldId,
      value: newValue
    });
  }

  // fill ONLY this field (not whole form)
  fillFields(
    [{ field_id: fieldId, value: newValue }],
    window.__LAST_FIELDS__
  );

  // update popup UI
  chrome.runtime.sendMessage({
    action: "STORE_RESULTS",
    results: window.__LAST_RESULTS__,
    fields: window.__LAST_FIELDS__
  });
}
function isVisible(el) {
  return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
}

function isIgnored(el) {
  const type = (el.type || "").toLowerCase();
  const name = (el.name || "").toLowerCase();
  const id = (el.id || "").toLowerCase();

  return (
    el.disabled ||
    !isVisible(el) ||
    ["hidden", "button", "submit", "reset", "image"].includes(type) ||
    name.includes("g-recaptcha") ||
    id.includes("g-recaptcha")
  );
}

function getLabelText(el) {
  let label = "";

  if (el.getAttribute("aria-label")) {
    label = el.getAttribute("aria-label");
  }

  if (!label && el.labels && el.labels.length > 0) {
    label = Array.from(el.labels)
      .map((l) => l.innerText.trim())
      .filter(Boolean)
      .join(" ");
  }

  if (!label) label = el.placeholder || "";
  if (!label) label = el.name || el.id || "";

  if (!label) {
    const parent = el.closest("label, .form-group, .field, .input-group, .control, div, section, article, li, form");
    if (parent) {
      const text = parent.innerText.replace(/\s+/g, " ").trim();
      if (text && text.length < 160) label = text;
    }
  }

  return label.trim();
}

function getOptionText(el) {
  const parts = [];

  const label = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null;
  if (label) parts.push(label.innerText.trim());

  if (el.getAttribute("aria-label")) parts.push(el.getAttribute("aria-label"));
  if (el.value) parts.push(el.value);
  if (el.parentElement && el.parentElement.innerText) parts.push(el.parentElement.innerText.trim());

  return parts.find(Boolean) || "";
}

function collectGroupOptions(groupEls) {
  return groupEls
    .map((el) => getOptionText(el))
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function extractFields() {
  const controls = Array.from(document.querySelectorAll("input, textarea, select"))
    .filter((el) => !isIgnored(el));

  const fields = [];
  const seenRadioGroups = new Set();
  const seenCheckboxGroups = new Set();

  controls.forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const type = (el.type || tag).toLowerCase();

    if (type === "radio") {
      const groupKey = `radio:${el.name || getLabelText(el)}`;
      if (seenRadioGroups.has(groupKey)) return;
      seenRadioGroups.add(groupKey);

      const groupEls = controls.filter(
        (x) => x.tagName.toLowerCase() === "input" && (x.type || "").toLowerCase() === "radio" && x.name === el.name
      );

      fields.push({
        id: `field_${fields.length}`,
        label: getLabelText(el),
        type: "radio",
        options: collectGroupOptions(groupEls.length ? groupEls : [el]),
        name: el.name || "",
        element: el
      });
      return;
    }

    if (type === "checkbox") {
      const groupKey = `checkbox:${el.name || getLabelText(el)}`;
      if (seenCheckboxGroups.has(groupKey)) return;
      seenCheckboxGroups.add(groupKey);

      const groupEls = controls.filter(
        (x) => x.tagName.toLowerCase() === "input" && (x.type || "").toLowerCase() === "checkbox" && x.name === el.name
      );

      fields.push({
        id: `field_${fields.length}`,
        label: getLabelText(el),
        type: "checkbox",
        options: collectGroupOptions(groupEls.length ? groupEls : [el]),
        name: el.name || "",
        element: el
      });
      return;
    }

    if (tag === "select") {
      fields.push({
        id: `field_${fields.length}`,
        label: getLabelText(el),
        type: "select",
        options: Array.from(el.options).map((o) => o.innerText.trim()).filter(Boolean),
        element: el
      });
      return;
    }

    if (tag === "textarea") {
      fields.push({
        id: `field_${fields.length}`,
        label: getLabelText(el),
        type: "textarea",
        options: [],
        element: el
      });
      return;
    }

    fields.push({
      id: `field_${fields.length}`,
      label: getLabelText(el),
      type: type,
      options: [],
      element: el
    });
  });

  return fields;
}

function fillFields(results, fields) {
  const fieldMap = new Map(fields.map((f) => [f.id, f]));

  results.forEach((res) => {
    const field = fieldMap.get(res.field_id);
    if (!field || !field.element) return;

    const el = field.element;
    const value = res.value;

    if (field.type === "radio") {
      fillRadioGroup(field, value);
      return;
    }

    if (field.type === "checkbox") {
      fillCheckboxGroup(field, value);
      return;
    }

    if (field.type === "select") {
      fillSelect(el, value);
      return;
    }



    setNativeValue(el, value);
  });
}

function setNativeValue(el, value) {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor && descriptor.set) {
    descriptor.set.call(el, value ?? "");
  } else {
    el.value = value ?? "";
  }

  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function fillSelect(el, value) {
  const target = String(value ?? "").toLowerCase().trim();
  const option = Array.from(el.options).find((o) => {
    const text = (o.innerText || o.textContent || "").toLowerCase().trim();
    return text === target || text.includes(target) || target.includes(text);
  });

  if (option) {
    el.value = option.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function fillRadioGroup(field, value) {
  const target = String(value ?? "").toLowerCase().trim();
  const radios = Array.from(
    document.querySelectorAll(`input[type="radio"]`)
  ).filter((r) => (field.name ? r.name === field.name : getLabelText(r) === field.label));

  for (const radio of radios) {
    const text = [radio.value, getOptionText(radio), radio.getAttribute("aria-label")]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .trim();

    if (text === target || text.includes(target) || target.includes(text)) {
      radio.click();
      radio.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return;
    }
  }

  const roleRadios = Array.from(document.querySelectorAll('[role="radio"]'));
  for (const radio of roleRadios) {
    const text = (radio.innerText || radio.getAttribute("aria-label") || "").toLowerCase().trim();
    if (text === target || text.includes(target) || target.includes(text)) {
      radio.click();
      radio.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return;
    }
  }
}

function fillCheckboxGroup(field, value) {
  const values = Array.isArray(value)
    ? value.map((v) => String(v).toLowerCase().trim())
    : String(value ?? "")
      .split(",")
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean);

  const checkboxes = Array.from(document.querySelectorAll(`input[type="checkbox"]`)).filter((c) =>
    field.name ? c.name === field.name : getLabelText(c) === field.label
  );

  checkboxes.forEach((cb) => {
    const text = [cb.value, getOptionText(cb), cb.getAttribute("aria-label")]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .trim();

    if (values.some((v) => text === v || text.includes(v) || v.includes(text))) {
      cb.click();
    }
  });
}



function getProfile() {
  return {
    name: "Venkata Aditya Gopalapuram",
    email: "venkataaditya897@gmail.com",
    phone: "8978057144",
    location: "Hyderabad",
    gender: "Male",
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
      }
    ],
    projects: [
      {
        name: "AutoApply AI – Telegram Job Outreach Agent",
        description: "Built an AI system that monitors Telegram channels, extracts job data, and generates personalized outreach emails using LLMs. Implemented async pipelines with Telethon. Added a Chrome extension to assist in filling job application forms with AI-generated responses under user supervision."
      },
      {
        name: "Multi-Agent CRM Intake Automation",
        description: "Developed a multi-agent system using LangChain to process emails, PDFs, and structured data for automated CRM workflows and routing."
      },
      {
        name: "AI E-commerce Automation Pipeline",
        description: "Built a multi-service backend system to generate product content, images, and publish listings to Shopify using AI APIs and automation pipelines."
      }
    ],
    skills: [
      "Python", "Java", "C++", "JavaScript", "SQL", "HTML", "CSS",
      "FastAPI", "Flask", "React", "Node.js", "Express.js", "Laravel",
      "MySQL", "PostgreSQL", "MongoDB", "Docker", "Linux", "Git", "GitHub",
      "RAG", "LangChain", "CrewAI", "Prompt Engineering", "Vector Databases",
      "Pandas", "TensorFlow", "OpenCV", "REST APIs", "Microservices",
      "Automation", "OOP", "DSA"
    ],
    legal: {
      authorized_to_work: true,
      require_sponsorship: false,
      citizen_india: true,
      government_position: false,
      has_family_in_company: false,
      worked_in_company_before: false,
      has_conflict_of_interest: false,
      has_disability: false,
      additional_work: false
    },
    preferences: {
      relocate: true,
      work_from_office: true,
      notice_period: "Immediate",
      expected_lpa: 8,
      ctc_lpa: 4,
      source: ["LinkedIn", "Glassdoor", "Naukri", "Company Website"]
    }
  };
}