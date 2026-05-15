const BASE_URL = "http://localhost:8000/google-form-autofill";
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

  // 🔥 ALSO fetch data for display
  loadProfileData();
});

async function loadProfileData() {
  const response = await fetch(`${BASE_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      fields: [], // not needed here
      profile: getProfile()
    })
  });

  const data = await response.json();

  renderData(data.profile);
}

function getProfile() {
  return {
    name: "Venkata Aditya Gopalapuram",
    email: "venkataaditya897@gmail.com",
    phone: "8978057144",
    location: "Hyderabad",
    linkedin: "https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a",
    github: "https://github.com/VenkataAditya897",
    preferences: {
      ctc_lpa: 4,
      expected_lpa: 8
    }
  };
}

function renderData(profile) {
  const box = document.getElementById("dataBox");

  box.innerHTML = "";

  const entries = [
    ["Name", profile.name],
    ["Email", profile.email],
    ["Phone", profile.phone],
    ["Location", profile.location],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
    ["CTC", profile.preferences?.ctc_lpa + " LPA"],
    ["Expected", profile.preferences?.expected_lpa + " LPA"]
  ];

  entries.forEach(([label, value]) => {
    const div = document.createElement("div");

    div.innerHTML = `
      <b>${label}:</b> ${value}
      <button data-value="${value}">Copy</button>
    `;

    div.querySelector("button").onclick = () => {
      navigator.clipboard.writeText(value);
    };

    box.appendChild(div);
  });
}