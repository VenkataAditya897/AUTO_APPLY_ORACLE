const PROFILE = {
  name: "Venkata Aditya Gopalapuram",
  email: "venkataaditya897@gmail.com",
  phone: "8978057144",
  location: "Hyderabad",
  gender: "Male",
  linkedin: "https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a",
  github: "https://github.com/VenkataAditya897",
  resume_url: "https://drive.google.com/file/d/1bw8R1GJfFNWPROYZcK0CQjKh0ipMpDW8/view?usp=sharing",
  graduation_year: "2025",
  preferences: {
    ctc_lpa: 0,
    expected_lpa: 1200000,
    notice_period: "Immediate",
    relocate: true,
    work_from_office: true
  }
};
let GENERATED = [];
const QUICK_COPY = {
  linkedin: "https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a",
  github: "https://github.com/VenkataAditya897",
  phone: "8978057144",
  email: "venkataaditya897@gmail.com",
  college: "Sreenidhi Institute of Science and Technology",
  graduation_year: "2025",

  job1_name: "Tekisho Infotech Pvt Ltd",
  job1_role: "AI Innovation Associate Intern",
  job1_desc: `Engineered multi-agent AI workflows using LangChain, enabling autonomous task decomposition and parallel agent execution for enterprise use cases. Built and integrated end-to-end AI applications with backend APIs, connecting RAG pipelines and vector database retrieval to production services. Recognised as Best Performer Intern and awarded a cash performance bonus within 2 months of joining out of the full intern cohort. Optimised prompt engineering strategies across multiple LLM models, improving output consistency and reducing iteration cycles significantly.`,

  job2_name: "Smart Ecom Tech",
  job2_role: "Software Developer AI Intern",
  job2_desc: `Designed and shipped AI-driven backend systems using OpenAI and Gemini APIs for automated image generation, computer vision workflows, and ecommerce content creation reducing manual product listing effort by 70%. Developed and deployed Shopline applications and automation pipelines using Python, Node.js, and Laravel; handled web scraping, data processing, and Linux production deployments end-to-end. Improved AI pipeline throughput through batch processing and prompt optimisation, cutting average inference latency on high-volume image processing tasks. Completed internship with a Letter of Recommendation from the Hiring Manager, recognising strong debugging skills, fast learning, and impactful delivery of AI automation solutions.`,
  job3_name: "Eli Lilly Services India Pvt Ltd",
  job3_role: "CTI Data Intern",
  job3_desc: `Building and deploying AI agent systems using the Model Context Protocol (MCP) to automate manual workflows for internal teams, orchestrating LLM agents across enterprise services and platforms. Migrating data pipelines from AWS Glue to Databricks, writing SQL for data transformation and validation and contributing to pipeline logic in PySpark. Partnering cross-functionally with engineering teams to identify manual, repetitive processes and replace them with agentic AI solutions at enterprise scale.`,
  resume_url: "https://drive.google.com/file/d/1bw8R1GJfFNWPROYZcK0CQjKh0ipMpDW8/view?usp=sharing"
};

// 🔥 LOAD FROM STORAGE WHEN POPUP OPENS
document.addEventListener("DOMContentLoaded", async () => {
  renderQuickCopy();
  const data = await chrome.storage.local.get("generated_results");
  GENERATED = data.generated_results || [];
});

// 🔥 LISTEN + SAVE
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "STORE_RESULTS") {
    GENERATED = msg.results || [];

    await chrome.storage.local.set({
      generated_results: GENERATED
    });

  }
});
function renderQuickCopy() {
  const box = document.getElementById("dataBox");

  const items = [
    ["LinkedIn", QUICK_COPY.linkedin],
    ["GitHub", QUICK_COPY.github],
    ["Phone", QUICK_COPY.phone],
    ["Email", QUICK_COPY.email],
    ["College", QUICK_COPY.college],

    ["Tekisho Name", QUICK_COPY.job1_name],
    ["Tekisho Role", QUICK_COPY.job1_role],
    ["Tekisho Desc", QUICK_COPY.job1_desc],

    ["Smart Ecom Name", QUICK_COPY.job2_name],
    ["Smart Ecom Role", QUICK_COPY.job2_role],
    ["Smart Ecom Desc", QUICK_COPY.job2_desc],
    ["Eli Lilly Name", QUICK_COPY.job3_name],
    ["Eli Lilly Role", QUICK_COPY.job3_role],
    ["Eli Lilly Description", QUICK_COPY.job3_desc],
    ["atch Resume", QUICK_COPY.resume_url]
  ];

  box.innerHTML = "";

  items.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "copy-item";
    row.title = "Click to copy";

    const content = document.createElement("div");

    const title = document.createElement("div");
    title.className = "copy-label";
    title.textContent = label;

    const val = document.createElement("div");
    val.className = "copy-value";
    val.textContent = value;

    content.appendChild(title);
    content.appendChild(val);

    const toast = document.createElement("div");
    toast.className = "copy-toast";
    toast.textContent = "Copied!";

    row.onclick = () => {
      navigator.clipboard.writeText(value);
      row.classList.add("copied");
      setTimeout(() => row.classList.remove("copied"), 1500);
    };

    row.appendChild(content);
    row.appendChild(toast);
    box.appendChild(row);
  });
}
function renderGenerated() {
  const box = document.getElementById("dataBox");
  box.innerHTML = "<h3>Generated Answers</h3>";

  GENERATED.forEach((item) => {
    if (!item.value) return;

    // 🔥 ONLY SHOW LONG TEXT (>40 chars)
    if (item.value.length < 40) return;

    const wrapper = document.createElement("div");
    wrapper.className = "gen-wrapper";

    const title = document.createElement("div");
    title.className = "gen-title";
    title.innerHTML = `<b>${item.field_id}</b>`;

    const textarea = document.createElement("textarea");
    textarea.className = "gen-textarea";
    textarea.value = item.value;

    const input = document.createElement("input");
    input.className = "gen-input";
    input.placeholder = "Tell AI what to change...";

    const btn = document.createElement("button");
    btn.className = "gen-btn";
    btn.textContent = "Regenerate";

    btn.onclick = async () => {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      });

      chrome.tabs.sendMessage(tab.id, {
        action: "RETRY_FIELD",
        fieldId: item.field_id,
        customHint: input.value
      });
    };

    wrapper.appendChild(title);
    wrapper.appendChild(textarea);
    wrapper.appendChild(input);
    wrapper.appendChild(btn);

    box.appendChild(wrapper);
  });
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("fillBtn").addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });

    chrome.tabs.sendMessage(tab.id, {
      action: "FILL_GENERIC"
    });
  });

});

function renderData(profile) {
  const box = document.getElementById("dataBox");
  box.innerHTML = "";

  const entries = [
    ["Name", profile.name],
    ["Email", profile.email],
    ["Phone", profile.phone],
    ["Location", profile.location],
    ["Gender", profile.gender],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
    ["Resume", profile.resume_url],
    ["CTC", `${profile.preferences?.ctc_lpa} LPA`],
    ["Expected", `${profile.preferences?.expected_lpa} LPA`],
    ["Notice Period", profile.preferences?.notice_period],
    ["Relocate", profile.preferences?.relocate ? "Yes" : "No"],
    ["Work From Office", profile.preferences?.work_from_office ? "Yes" : "No"]
  ];

  entries.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "copy-item";
    row.title = "Click to copy";

    const content = document.createElement("div");

    const title = document.createElement("div");
    title.className = "copy-label";
    title.textContent = label;

    const val = document.createElement("div");
    val.className = "copy-value";
    val.textContent = value;

    content.appendChild(title);
    content.appendChild(val);

    const toast = document.createElement("div");
    toast.className = "copy-toast";
    toast.textContent = "Copied!";

    row.onclick = () => {
      navigator.clipboard.writeText(String(value));
      row.classList.add("copied");
      setTimeout(() => row.classList.remove("copied"), 1500);
    };

    row.appendChild(content);
    row.appendChild(toast);
    box.appendChild(row);
  });
}