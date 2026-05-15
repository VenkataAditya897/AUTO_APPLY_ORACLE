const PROFILE = {
  name: "Venkata Aditya Gopalapuram",
  email: "venkataaditya897@gmail.com",
  phone: "8978057144",
  location: "Hyderabad",
  gender: "Male",
  linkedin: "https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a",
  github: "https://github.com/VenkataAditya897",
  resume_url: "https://drive.google.com/file/d/1onE5vKiQRFBXkZcaa1JvkxfxjeR_LrkO/view?usp=sharing",
  preferences: {
    ctc_lpa: 4,
    expected_lpa: 8,
    notice_period: "Immediate",
    relocate: true,
    work_from_office: true
  }
};
let GENERATED = [];

// 🔥 LOAD FROM STORAGE WHEN POPUP OPENS
document.addEventListener("DOMContentLoaded", async () => {
  const data = await chrome.storage.local.get("generated_results");
  GENERATED = data.generated_results || [];
  renderGenerated();
});

// 🔥 LISTEN + SAVE
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "STORE_RESULTS") {
    GENERATED = msg.results || [];

    await chrome.storage.local.set({
      generated_results: GENERATED
    });

    renderGenerated();
  }
});
function renderGenerated() {
  const box = document.getElementById("dataBox");
  box.innerHTML = "<h3>Generated Answers</h3>";

  GENERATED.forEach((item) => {
    if (!item.value) return;

    // 🔥 ONLY SHOW LONG TEXT (>40 chars)
    if (item.value.length < 40) return;

    const wrapper = document.createElement("div");
    wrapper.style.border = "1px solid #ddd";
    wrapper.style.padding = "8px";
    wrapper.style.marginBottom = "10px";

    const title = document.createElement("div");
    title.innerHTML = `<b>${item.field_id}</b>`;
    title.style.marginBottom = "4px";

    const textarea = document.createElement("textarea");
    textarea.value = item.value;
    textarea.style.width = "100%";
    textarea.style.height = "80px";

    const input = document.createElement("input");
    input.placeholder = "Tell AI what to change...";
    input.style.width = "100%";
    input.style.marginTop = "6px";

    const btn = document.createElement("button");
    btn.textContent = "Regenerate";
    btn.style.marginTop = "6px";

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
    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.gap = "8px";
    row.style.alignItems = "center";
    row.style.marginBottom = "8px";

    const text = document.createElement("div");
    text.style.flex = "1";
    text.innerHTML = `<b>${label}:</b> ${value}`;

    const btn = document.createElement("button");
    btn.textContent = "Copy";
    btn.style.padding = "4px 8px";
    btn.onclick = () => navigator.clipboard.writeText(String(value));

    row.appendChild(text);
    row.appendChild(btn);
    box.appendChild(row);
  });
}