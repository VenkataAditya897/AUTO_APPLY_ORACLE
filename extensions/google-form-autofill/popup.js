const BASE_URL = "http://autoapply-ai.duckdns.org/google-form-autofill";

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
  job3_desc: `Building and deploying AI agent systems using the Model Context Protocol (MCP) to automate manual workflows for internal teams, orchestrating LLM agents across enterprise services and platforms. Migrating data pipelines from AWS Glue to Databricks, writing SQL for data transformation and validation and contributing to pipeline logic in PySpark. Partnering cross-functionally with engineering teams to identify manual, repetitive processes and replace them with agentic AI solutions at enterprise scale.`
};

document.addEventListener("DOMContentLoaded", () => {
  renderQuickCopy();
});

document.getElementById("fillBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  // 🔥 Inject + autofill
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });

  chrome.tabs.sendMessage(tab.id, {
    action: "FILL_FORM"
  });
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
    ["Eli Lilly Description", QUICK_COPY.job3_desc]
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