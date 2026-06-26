const { chromium } = require("playwright");
const { Pool } = require("pg");
const axios = require("axios");
const crypto = require("crypto");
const path = require("path");
const FormData = require("form-data");
require("dotenv").config();
const readline = require("readline");
const fs = require("fs");

const SCREENSHOT_DIR = path.join(__dirname, "error_screenshots");

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const HTML_DIR = path.join(__dirname, "debug_html");

if (!fs.existsSync(HTML_DIR)) {
    fs.mkdirSync(HTML_DIR, { recursive: true });
}


const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const DESTINATION = process.env.DESTINATION || "telegram";
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:8000";
const SCRAPER_API_KEY = process.env.SCRAPER_API_KEY || "";

const COMMUNITY_URL = "https://nas.com/techuprise-insider-club/community";
const USER_DATA_DIR = path.join(__dirname, "nas_profile");
const NAS_EMAIL = process.env.NAS_EMAIL;
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const MAX_POSTS = 35;
const MAX_LOOKBACK_MINUTES = 30 * 60;

function parseRelativeAgeMinutes(text) {
  const t = clean(text).toLowerCase();
  if (!t || t.includes("just now")) return 0;
  const match = t.match(/(\d+)\s*(m|h|d)\s*ago/);
  if (!match) return null;
  const n = parseInt(match[1], 10);
  const unit = match[2];
  if (unit === "m") return n;
  if (unit === "h") return n * 60;
  if (unit === "d") return n * 24 * 60;
  return null;
}

function clean(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

// ── CHANGE 1: Added makeFingerprint function ──
function makeFingerprint(title, fullText) {
  const body = String(fullText || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);

  const fingerprint = `${String(title).trim()}|||${body}`;

  console.log("\n===== FINGERPRINT =====");
  console.log(fingerprint);
  console.log("=======================\n");

  return fingerprint;
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getIndianTime() {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatJobPost(text) {
  text = String(text || "");
  text = text.replace(/\r/g, "");
  text = text.replace(/•/g, "\n• ");
  text = text.replace(/👉/g, "\n👉 ");
  text = text.replace(/🔹/g, "\n🔹 ");
  text = text.replace(/✅/g, "\n✅ ");
  text = text.replace(/📍/g, "\n📍 ");
  text = text.replace(/📩/g, "\n📩 ");
  text = text.replace(/\.\s([A-Z])/g, ".\n\n$1");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/^.*?(TechUprise|creator).*?\d+\s*(m|h|d)\s*ago.*$/gim, "");
  text = text.replace(/^.*?See more.*$/gim, "");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}

function extractField(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return clean(match[1]);
    }
  }
  return "";
}


const NETWORK_ERROR_CODES = new Set([
  "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT",
  "ENOTFOUND", "EPIPE", "EAI_AGAIN", "ECONNABORTED"
]);
async function debugState(page, name) {
    const ts = Date.now();

    try {
        await page.screenshot({
            path: `${SCREENSHOT_DIR}/${ts}-${name}.png`,
            fullPage: true
        });

        await fs.promises.writeFile(
            `${SCREENSHOT_DIR}/${ts}-${name}.html`,
            await page.content()
        );

        console.log("Saved debug:", name);
    } catch (e) {
        console.log("Couldn't save debug:", e.message);
    }
}
async function saveDebugHtml(page, name) {

    try {

        const file = path.join(
            HTML_DIR,
            `${Date.now()}-${name}.html`
        );

        const html = await page.content();

        fs.writeFileSync(file, html);

        console.log("HTML saved:", file);

        return file;

    } catch (e) {

        console.log("Couldn't save HTML:", e.message);

        return null;
    }

}
async function sendTelegramMessage(text) {
  const MAX_RETRIES = 5;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await axios.post(
        `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`,
        {
          chat_id: TELEGRAM_CHAT_ID,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: false,
        },
        { timeout: 20000 }
      );
      return true;
    } catch (err) {
      const data = err?.response?.data;
      const code = err?.code;
      console.log(`Telegram Error (attempt ${attempt}/${MAX_RETRIES}):`, data || err.message);
      if (data?.error_code === 429 && data?.parameters?.retry_after) {
        const waitSeconds = data.parameters.retry_after;
        console.log(`Rate limited. Waiting ${waitSeconds}s...`);
        await new Promise((r) => setTimeout(r, (waitSeconds + 1) * 1000));
        continue;
      }
      if (NETWORK_ERROR_CODES.has(code) || err.message?.includes("ECONNRESET")) {
        if (attempt < MAX_RETRIES) {
          const waitSeconds = Math.pow(2, attempt);
          console.log(`Network error (${code}). Retrying in ${waitSeconds}s...`);
          await new Promise((r) => setTimeout(r, waitSeconds * 1000));
          continue;
        }
      }
      console.log("Permanent error, not retrying.");
      return false;
    }
  }
  console.log(`Failed after ${MAX_RETRIES} attempts.`);
  return false;
}

async function sendWebhookMessage(text) {
  try {
    await axios.post(
      `${API_BASE_URL}/webhooks/jobs`,
      {
        message_text: text,
        source: "nas-community"
      },
      {
        headers: { "x-api-key": SCRAPER_API_KEY },
        timeout: 20000
      }
    );
    return true;
  } catch (err) {
    console.log("Webhook Error:", err?.response?.data || err.message);
    return false;
  }
}

async function loadCommunityPage(page) {
  console.log("Loading community page...");

  await page.goto(COMMUNITY_URL, {
    waitUntil: "domcontentloaded",
    timeout: 120000
  });

  await page.waitForTimeout(3000);

  console.log("Community page loaded.");
}

async function closeOverlay(page) {
  const overlaySelector = "div.overflow-y-auto.fixed";
  const isVisible = await page.locator(overlaySelector).isVisible().catch(() => false);
  if (!isVisible) {
    console.log("Overlay already closed.");
    return true;
  }
  try {
    const backBtn = page.locator(`button.c-m svg path[d*="15.843"]`).locator("xpath=../..");
    if ((await backBtn.count()) > 0) {
      await backBtn.first().click({ force: true });
      console.log("Clicked back button (svg path match).");
      const gone = await waitForOverlayGone(page, overlaySelector);
      if (gone) return true;
    }
  } catch (e) {
    console.log("Back btn attempt 1 failed:", e.message);
  }
  try {
    const backBtn = page.locator("div.max-w-\\[560px\\].mx-auto.mb-16 button").first();
    if ((await backBtn.count()) > 0) {
      await backBtn.click({ force: true });
      console.log("Clicked back button (wrapper match).");
      const gone = await waitForOverlayGone(page, overlaySelector);
      if (gone) return true;
    }
  } catch (e) {
    console.log("Back btn attempt 2 failed:", e.message);
  }
  console.log("Pressing Escape...");
  await page.keyboard.press("Escape");
  const gone = await waitForOverlayGone(page, overlaySelector);
  if (gone) return true;
  console.log("Force-hiding overlay via JS...");
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) el.remove();
  }, overlaySelector);
  await page.waitForTimeout(500);
  return false;
}

async function waitForOverlayGone(page, overlaySelector, timeout = 8000) {
  try {
    await page.waitForFunction(
      (sel) => {
        const el = document.querySelector(sel);
        if (!el) return true;
        const style = window.getComputedStyle(el);
        return style.display === "none" || style.visibility === "hidden" || style.opacity === "0";
      },
      overlaySelector,
      { timeout }
    );
    await page.waitForTimeout(600);
    console.log("Overlay is gone.");
    return true;
  } catch {
    console.log("Overlay did not disappear within timeout.");
    return false;
  }
}

async function readCardPreview(page, index) {
  const card = page.locator(".c-MemberCard").nth(index);
  let previewTitle = "", previewBody = "", previewAuthor = "", previewTime = "";
  try { previewTitle = clean(await card.locator(".text-heading-sm").first().textContent()); } catch { }
  try { previewAuthor = clean(await card.locator(".c-PostAuthorData .text-label-md").first().textContent()); } catch { }
  try { previewTime = clean(await card.locator(".text-label-sm.text-dark-1b").first().textContent()); } catch { }
  try { previewBody = clean(await card.locator(".relative.text-para-sm").first().textContent()); } catch { }
  return { previewTitle, previewBody, previewAuthor, previewTime };
}

async function openCardAndWaitForTitle(page, cardIndex, expectedTitle) {
  const overlaySelector = "div.overflow-y-auto.fixed";
  const card = page.locator(".c-MemberCard").nth(cardIndex);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const titleEl = card.locator(".text-heading-sm").first();
  try {
    await titleEl.click({ force: true });
  } catch {
    await card.click({ force: true });
  }
  await page.waitForSelector(overlaySelector, { timeout: 12000 });
  if (expectedTitle) {
    try {
      await page.waitForFunction(
        ({ sel, title }) => {
          const overlay = document.querySelector(sel);
          if (!overlay) return false;
          const heading = overlay.querySelector(".text-heading-sm");
          if (!heading) return false;
          return heading.textContent.trim() === title.trim();
        },
        { sel: overlaySelector, title: expectedTitle },
        { timeout: 10000 }
      );
      console.log(`Overlay confirmed: "${expectedTitle}"`);
    } catch {
      let actualTitle = "";
      try {
        actualTitle = clean(await page.locator(`${overlaySelector} .text-heading-sm`).first().textContent());
      } catch { }
      if (actualTitle && actualTitle !== expectedTitle) {
        throw new Error(`Stale overlay detected! Expected "${expectedTitle}" but got "${actualTitle}". Skipping.`);
      }
      console.log(`Warning: could not confirm title match, proceeding (actual: "${actualTitle}").`);
    }
  }
  await page.waitForTimeout(800);
}

async function expandSeeMore(page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const seeMore = page.locator("div.overflow-y-auto.fixed").locator("text=/See more/i").first();
      if ((await seeMore.count()) > 0) {
        await seeMore.click({ force: true });
        await page.waitForTimeout(800);
      } else {
        break;
      }
    } catch {
      break;
    }
  }
}

async function ensureCardVisible(page, targetIndex) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const count = await page.locator(".c-MemberCard").count();
    console.log(`Visible cards: ${count}, need index: ${targetIndex}`);
    if (count > targetIndex) {
      const card = page.locator(".c-MemberCard").nth(targetIndex);
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      return true;
    }
    await page.evaluate(() => { window.scrollBy(0, window.innerHeight * 0.9); });
    await page.waitForTimeout(1500);
  }
  return false;
}
async function captureFailure(page, name) {
  const file = path.join(
    SCREENSHOT_DIR,
    `${Date.now()}-${name}.png`
  );

  try {
    await page.screenshot({
      path: file,
      fullPage: true
    });

    console.log("Screenshot saved:", file);

    return file;
  } catch (e) {
    console.log("Failed to capture screenshot:", e.message);
    return null;
  }
}
async function sendTelegramPhoto(file, caption) {
  try {
    const form = new FormData();

    form.append("chat_id", TELEGRAM_CHAT_ID);
    form.append("caption", caption);
    form.append("photo", fs.createReadStream(file));

    const res = await axios.post(
      `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendPhoto`,
      form,
      {
        headers: form.getHeaders(),
        timeout: 30000,
        maxBodyLength: Infinity,
      }
    );

    console.log("Screenshot sent to Telegram.");
    return true;

  } catch (e) {
    console.log("========== TELEGRAM PHOTO ERROR ==========");
    console.log("Message:", e.message);
    console.log("Status:", e.response?.status);
    console.log("Data:", e.response?.data);
    console.log("==========================================");
    return false;
  }
}
async function ensureLoggedIn(page) {

  console.log("Checking login state...");

  for (let attempt = 0; attempt < 50; attempt++) {

    // Login popup already open
    if (await page.locator('[data-test-id="Continue with email"]').count()) {
      console.log("Login popup detected.");
      await loginFlow(page);
      return;
    }

    // OTP screen already open
    if (await page.locator('[data-test-id="otpCode-input"]').count()) {
      console.log("OTP screen detected.");
      await waitForOtp(page);
      return;
    }

    // Already logged in
    if (await page.locator(".c-MemberCard").count()) {
      console.log("Already logged in.");
      return;
    }

    await page.waitForTimeout(500);
  }
  const file = await captureFailure(page, "login-state");

  if (file) {
    await sendTelegramPhoto(
      file,
      "❌ NAS Scraper\nUnable to determine login state."
    );
  }
  await saveDebugHtml(page, "login-state");

  throw new Error("Unable to determine login state.");

}
async function waitForOtp(page) {

  const otpInput = page.locator('[data-test-id="otpCode-input"]');

  await otpInput.waitFor({
    state: "visible",
    timeout: 300000
  });

  console.log("");
  console.log("====================================");
  console.log("OTP already requested.");
  console.log("Enter the OTP below.");
  console.log("====================================");

  const otp = await getOtpFromTerminal();

  await otpInput.fill(otp);


  // Give NAS a moment to auto-submit
  await page.waitForTimeout(1500);

  await Promise.race([
    page.waitForSelector('button:has-text("My Purchases")')
]);

  console.log("Login complete.");
}
async function getOtpFromTerminal() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question("\nEnter OTP: ", (otp) => {
      rl.close();
      resolve(otp.trim());
    });
  });
}
async function loginFlow(page) {

  console.log("Starting login...");

  const emailInput = page.locator('input[placeholder="Email"]');

  await emailInput.waitFor({
    state: "visible",
    timeout: 30000
  });

  await emailInput.fill(NAS_EMAIL);

  console.log("Email entered.");

  await page.locator(
    '[data-test-id="Continue with email"]'
  ).click();

  console.log("");
  console.log("====================================");
  console.log("ENTER OTP IN THE BROWSER");
  console.log("Waiting for successful login...");
  console.log("====================================");
  console.log("");

  // Wait until the email input disappears
  const otpInput = page.locator('[data-test-id="otpCode-input"]');

  await otpInput.waitFor({
    state: "visible",
    timeout: 30000
  });

  console.log("");
  console.log("====================================");
  console.log("OTP sent to your email.");
  console.log("Enter the OTP below.");
  console.log("====================================");

  const otp = await getOtpFromTerminal();

  await otpInput.fill(otp);

  // If there is a Verify/Continue button

// Give NAS time to auto-submit
await page.waitForTimeout(1500);

  await otpInput.waitFor({
    state: "hidden",
    timeout: 300000
  });

  console.log("");
  console.log("====================================");
  console.log("ENTER OTP");
  console.log("Waiting for successful login...");
  console.log("====================================");
  console.log("");

  // Wait until OTP screen closes
  await otpInput.waitFor({
    state: "hidden",
    timeout: 300000
  });

  // Now verify login really succeeded
  await page.waitForFunction(() => {
    return document.querySelector(".c-MemberCard") !== null;
  }, {
    timeout: 300000
  });

  console.log("Login successful.");

}
async function scrapeOpenPost(page) {
  const overlay = page.locator("div.overflow-y-auto.fixed");
  let title = "";
  try { title = clean(await overlay.locator(".text-heading-sm").first().textContent()); } catch { }
  let author = "";
  try { author = clean(await overlay.locator(".c-PostAuthorData .text-label-md").first().textContent()); } catch { }
  let time = "";
  try { time = clean(await overlay.locator(".text-label-sm.text-dark-1b").first().textContent()); } catch { }
  let fullText = "";
  try {
    const paragraphs = await overlay.locator("[data-lexical-editor='true'] p").allTextContents();
    fullText = paragraphs.map((x) => clean(x)).filter(Boolean).join("\n\n");
  } catch { }
  if (!fullText) {
    try { fullText = clean(await overlay.locator("[data-lexical-editor='true']").innerText()); } catch { }
  }
  if (title && fullText.startsWith(title)) {
    fullText = fullText.replace(title, "").trim();
  }
  fullText = fullText.replace(/^.*?(TechUprise|Creator).*?\d+\s*(m|h|d)\s*ago.*$/gim, "");
  fullText = fullText.replace(/See more/gi, "");
  fullText = fullText.replace(/\n{3,}/g, "\n\n").trim();
  return { title, author, time, fullText };
}


(async () => {
  let page;
  try {
    console.log("Launching browser...");

    const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
      headless: true,
      viewport: null,
      args: ["--start-maximized"]
    });

    page = context.pages()[0] || await context.newPage();

    let runId;
    let stats = { total_found: 0, inserted: 0, duplicates: 0, failures: 0 };
    try {
      const resRun = await pool.query("INSERT INTO nas_scraper_runs DEFAULT VALUES RETURNING id");
      runId = resRun.rows[0].id;
    } catch (e) {
      console.error("Failed to create scraper run:", e);
      await saveDebugHtml(page, "fatal-error");
      process.exit(1);
    }
    await loadCommunityPage(page);
    
    await ensureLoggedIn(page);

    let processed = 0;


    for (let i = 0; ; i++) {
      console.log(`\n--- Processing card ${i + 1} ---`);

      try {
        await closeOverlay(page);
        await page.waitForSelector(".c-MemberCard", { timeout: 10000 });
        await page.waitForTimeout(300);

        const ok = await ensureCardVisible(page, i);
        if (!ok) {
          console.log(`Card ${i + 1} never loaded, skipping.`);
          continue;
        }

        const { previewTitle, previewBody, previewAuthor, previewTime } = await readCardPreview(page, i);

        if (!previewTitle) {
          console.log(`Card ${i + 1}: could not read title, skipping.`);
          continue;
        }

        const ageMinutes = parseRelativeAgeMinutes(previewTime);
        if (ageMinutes !== null && ageMinutes > MAX_LOOKBACK_MINUTES) {
          console.log(`Reached 2-day cutoff at "${previewTitle}" (${previewTime}).`);
          break;
        }

        // ── CHANGE 4: Use .has() instead of .includes() for Set ──
        const previewFingerprint = makeFingerprint(previewTitle, previewBody);

        stats.total_found++;
        const resPreview = await pool.query("SELECT 1 FROM nas_scraped_posts WHERE fingerprint = $1", [previewFingerprint]);
        const resPrevPending = await pool.query("SELECT 1 FROM nas_pending_messages WHERE fingerprint = $1", [previewFingerprint]);

        if (resPreview.rowCount > 0 || resPrevPending.rowCount > 0) {
          console.log(`Already scraped fingerprint match.`);
          stats.duplicates++;
          break;
        }

        console.log(`Opening: "${previewTitle}"`);
        await ensureCardVisible(page, i);
        await openCardAndWaitForTitle(page, i, previewTitle);
        await expandSeeMore(page);

        const { title, author, time, fullText } = await scrapeOpenPost(page);

        const finalTitle = title || previewTitle;
        const finalAuthor = author || previewAuthor;
        const finalTime = time || previewTime;

        console.log(`Scraped: "${finalTitle}"`);

        // ── CHANGE 5: Database check ──
        const fingerprint = makeFingerprint(finalTitle, fullText);
        const resFinal = await pool.query("SELECT 1 FROM nas_scraped_posts WHERE fingerprint = $1", [fingerprint]);
        const resFinalPending = await pool.query("SELECT 1 FROM nas_pending_messages WHERE fingerprint = $1", [fingerprint]);

        if (resFinal.rowCount > 0 || resFinalPending.rowCount > 0) {
          console.log(`Already scraped final fingerprint match.`);
          stats.duplicates++;
          break;
        }

        const formattedText = formatJobPost(fullText);

        const location = extractField(formattedText, [
          /Location\s*:\s*(.+)/i,
          /📍\s*(.+)/i,
        ]);
        const experience = extractField(formattedText, [
          /(\d+\+?\s*(?:years?|yrs?|YOE))/i,
        ]);
        const email = extractField(formattedText, [
          /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,})/i,
        ]);

        const message = `
🚀 <b>${escapeHtml(finalTitle)}</b>


🕒 <b>Posted:</b> ${escapeHtml(getIndianTime())}

${location ? `📍 <b>Location:</b> ${escapeHtml(location)}\n` : ""}
${experience ? `💼 <b>Experience:</b> ${escapeHtml(experience)}\n` : ""}
${email ? `📧 <b>Contact:</b> ${escapeHtml(email)}\n` : ""}

━━━━━━━━━━━━━━━

${escapeHtml(formattedText).slice(0, 3200)}

━━━━━━━━━━━━━━━

🔥 <b>Daily Jobs + Smart Apply</b>
`.trim();

        await pool.query(
          "INSERT INTO nas_pending_messages (message, preview_title, final_title, fingerprint) VALUES ($1, $2, $3, $4)",
          [message, previewTitle, finalTitle, fingerprint]
        );

        console.log(`Saved: "${finalTitle}"`);
        processed++;

        if (processed >= MAX_POSTS) {
          console.log(`Reached MAX_POSTS limit (${MAX_POSTS}).`);
          break;
        }

        await closeOverlay(page);
        await page.waitForSelector(".c-MemberCard", { timeout: 15000 });
        await page.waitForTimeout(500);

      } catch (err) {
        console.log(`ERROR on card ${i + 1}:`, err.message);
        try {
          await page.keyboard.press("Escape");
          await page.waitForTimeout(2000);
          const overlayGone = await waitForOverlayGone(page, "div.overflow-y-auto.fixed", 5000);
          if (!overlayGone) {
            await page.evaluate(() => {
              const el = document.querySelector("div.overflow-y-auto.fixed");
              if (el) el.remove();
            });
          }
          await page.waitForSelector(".c-MemberCard", { timeout: 10000 });
        } catch {
          console.log("Recovery failed, reloading page...");
          await loadCommunityPage(page);
        }
      }
    }

    console.log("\\nSending messages oldest → newest...");
    const resPending = await pool.query("SELECT * FROM nas_pending_messages ORDER BY created_at ASC");
    const messagesToSend = resPending.rows;

    for (const item of messagesToSend) {
      console.log(`Sending: "${item.final_title}"`);

      let sent = false;
      if (DESTINATION === "autoapply") {
        sent = await sendWebhookMessage(item.message);
      } else {
        sent = await sendTelegramMessage(item.message);
      }

      if (!sent) {
        console.log("Failed permanently. Keeping in queue.");
        stats.failures++;
        continue;
      }

      // Insert into scraped posts
      try {
        await pool.query(
          "INSERT INTO nas_scraped_posts (fingerprint) VALUES ($1) ON CONFLICT DO NOTHING",
          [item.fingerprint]
        );
      } catch (err) {
        console.error("Error inserting into nas_scraped_posts:", err);
      }

      // Remove from pending messages
      try {
        await pool.query("DELETE FROM nas_pending_messages WHERE id = $1", [item.id]);
      } catch (err) {
        console.error("Error deleting from nas_pending_messages:", err);
      }

      stats.inserted++;
      console.log(`Sent + removed from queue: "${item.final_title}"`);
      await page.waitForTimeout(2000);
    }
    let summary =
`📊 NAS Scraper Finished

✅ New posts: ${stats.inserted}
🔍 Posts checked: ${stats.total_found}
❌ Failures: ${stats.failures}`;

if (stats.inserted === 0) {
    summary += "\n\nNo new posts found.\nLatest post was already scraped.";
}

await sendTelegramMessage(summary);

    // Update run stats
    await pool.query(
      "UPDATE nas_scraper_runs SET total_found = $1, inserted = $2, duplicates = $3, failures = $4, completed_at = NOW() WHERE id = $5",
      [stats.total_found, stats.inserted, stats.duplicates, stats.failures, runId]
    );

    console.log(`\nDONE. Processed ${processed} new posts.`);
    try {
    if (page) {
        await page.context().close();
    }
} catch {}

try {
    await pool.end();
} catch {}

process.exit(1);
  }
  catch (err) {

    console.error(err);

    const file = await captureFailure(page, "fatal-error");

if (file) {
    try {
        await sendTelegramPhoto(
            file,
            `❌ NAS Scraper crashed\n\n${err.stack || err.message}`
        );
    } catch (e) {
        console.log("Couldn't send Telegram alert:", e);
    }
}

console.error(err);

process.exit(1);
  }
})();
