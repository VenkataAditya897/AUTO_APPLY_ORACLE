const { chromium } = require("playwright");
const fs = require("fs");
const axios = require("axios");
const crypto = require("crypto");
require("dotenv").config();

const COMMUNITY_URL = "https://nas.com/techuprise-insider-club/community";
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const SCRAPED_FILE = "./scraped_posts.json";
const PENDING_FILE = "./pending_messages.json";
const MAX_POSTS = 15;
const MAX_LOOKBACK_MINUTES = 48 * 60;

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

  // normalize line breaks
  text = text.replace(/\r/g, "");

  // preserve bullets
  text = text.replace(/•/g, "\n• ");
  text = text.replace(/👉/g, "\n👉 ");
  text = text.replace(/🔹/g, "\n🔹 ");
  text = text.replace(/✅/g, "\n✅ ");
  text = text.replace(/📍/g, "\n📍 ");
  text = text.replace(/📩/g, "\n📩 ");

  // spacing after sentences
  text = text.replace(/\.\s([A-Z])/g, ".\n\n$1");

  // collapse crazy spacing
  text = text.replace(/\n{3,}/g, "\n\n");
  // remove NAS author/time lines
text = text.replace(
  /^.*?(TechUprise|creator).*?\d+\s*(m|h|d)\s*ago.*$/gim,
  ""
);

// remove common feed junk
text = text.replace(/^.*?See more.*$/gim, "");

// collapse spacing again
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


function loadScrapedPosts() {
  if (!fs.existsSync(SCRAPED_FILE)) {
    fs.writeFileSync(SCRAPED_FILE, JSON.stringify([]));
  }
  return JSON.parse(fs.readFileSync(SCRAPED_FILE, "utf-8"));
}

function saveScrapedPosts(posts) {
  fs.writeFileSync(SCRAPED_FILE, JSON.stringify(posts, null, 2));
}

function loadPendingMessages() {
  if (!fs.existsSync(PENDING_FILE)) {
    fs.writeFileSync(PENDING_FILE, JSON.stringify([]));
  }

  return JSON.parse(fs.readFileSync(PENDING_FILE, "utf-8"));
}

function savePendingMessages(messages) {
  fs.writeFileSync(
    PENDING_FILE,
    JSON.stringify(messages, null, 2)
  );
}

const NETWORK_ERROR_CODES = new Set([
  "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT",
  "ENOTFOUND", "EPIPE", "EAI_AGAIN", "ECONNABORTED"
]);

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
        { timeout: 20000 } // ← add axios timeout so it doesn't hang forever
      );

      return true;

    } catch (err) {
      const data = err?.response?.data;
      const code = err?.code;

      console.log(`Telegram Error (attempt ${attempt}/${MAX_RETRIES}):`, data || err.message);

      // ── Rate limit: wait exactly as long as Telegram says ──
      if (data?.error_code === 429 && data?.parameters?.retry_after) {
        const waitSeconds = data.parameters.retry_after;
        console.log(`Rate limited. Waiting ${waitSeconds}s...`);
        await new Promise((r) => setTimeout(r, (waitSeconds + 1) * 1000));
        continue; // don't count this as a retry attempt
      }

      // ── Network error: exponential backoff ──
      if (NETWORK_ERROR_CODES.has(code) || err.message?.includes("ECONNRESET")) {
        if (attempt < MAX_RETRIES) {
          const waitSeconds = Math.pow(2, attempt); // 2, 4, 8, 16 sec
          console.log(`Network error (${code}). Retrying in ${waitSeconds}s...`);
          await new Promise((r) => setTimeout(r, waitSeconds * 1000));
          continue;
        }
      }

      // ── Permanent failure (bad token, invalid chat_id, etc.) ──
      console.log("Permanent error, not retrying.");
      return false;
    }
  }

  console.log(`Failed after ${MAX_RETRIES} attempts.`);
  return false;
}


async function loadCommunityPage(page) {
  console.log("Loading community page...");
  await page.goto(COMMUNITY_URL, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  await page.waitForTimeout(6000);
  await page.waitForSelector(".c-MemberCard", { timeout: 60000 });
  console.log("Community page loaded.");
}

/**
 * Close the overlay and WAIT until it is fully gone from the DOM/visibility.
 * Returns true if closed cleanly, false if fallback was used.
 */
async function closeOverlay(page) {
  const overlaySelector = "div.overflow-y-auto.fixed";

  // Check if overlay is even visible
  const isVisible = await page.locator(overlaySelector).isVisible().catch(() => false);
  if (!isVisible) {
    console.log("Overlay already closed.");
    return true;
  }

  // Attempt 1: click the back button matched by the exact SVG path d-value
  try {
    const backBtn = page.locator(
      `button.c-m svg path[d*="15.843"]`
    ).locator("xpath=../..");  // go up two levels: path -> svg -> button
    if ((await backBtn.count()) > 0) {
      await backBtn.first().click({ force: true });
      console.log("Clicked back button (svg path match).");
      const gone = await waitForOverlayGone(page, overlaySelector);
      if (gone) return true;
    }
  } catch (e) {
    console.log("Back btn attempt 1 failed:", e.message);
  }

  // Attempt 2: click the wrapper button inside the known container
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

  // Attempt 3: Escape key
  console.log("Pressing Escape...");
  await page.keyboard.press("Escape");
  const gone = await waitForOverlayGone(page, overlaySelector);
  if (gone) return true;

  // Attempt 4: force-hide via JS as last resort
  console.log("Force-hiding overlay via JS...");
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) el.remove();
  }, overlaySelector);
  await page.waitForTimeout(500);
  return false;
}

/**
 * Wait until the overlay is gone (hidden or detached).
 * Returns true if gone within timeout, false otherwise.
 */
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
    await page.waitForTimeout(600); // small settle buffer
    console.log("Overlay is gone.");
    return true;
  } catch {
    console.log("Overlay did not disappear within timeout.");
    return false;
  }
}

/**
 * Read card preview data by index WITHOUT opening it.
 */
async function readCardPreview(page, index) {
  const card = page.locator(".c-MemberCard").nth(index);
  let previewTitle = "", previewBody = "", previewAuthor = "", previewTime = "";
  try {
    previewTitle = clean(await card.locator(".text-heading-sm").first().textContent());
  } catch {}
  try {
    previewAuthor = clean(await card.locator(".c-PostAuthorData .text-label-md").first().textContent());
  } catch {}
  try {
    previewTime = clean(await card.locator(".text-label-sm.text-dark-1b").first().textContent());
  } catch {}
  try {
    previewBody = clean(await card.locator(".relative.text-para-sm").first().textContent());
  } catch {}
  return { previewTitle, previewBody, previewAuthor, previewTime };
}

/**
 * Open a card by index and wait until the overlay shows the expected title.
 * Throws if the overlay shows a DIFFERENT title (stale overlay guard).
 */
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

  // Wait for overlay to appear
  await page.waitForSelector(overlaySelector, { timeout: 12000 });

  // Wait for the overlay to show the CORRECT title (not a stale one)
  if (expectedTitle) {
    try {
      await page.waitForFunction(
        ({ sel, title }) => {
          const overlay = document.querySelector(sel);
          if (!overlay) return false;
          const heading = overlay.querySelector(".text-heading-sm");
          if (!heading) return false;
          // Must match the full title, not just a prefix
          return heading.textContent.trim() === title.trim();
        },
        { sel: overlaySelector, title: expectedTitle },
        { timeout: 10000 }
      );
      console.log(`Overlay confirmed: "${expectedTitle}"`);
    } catch {
      // Read what the overlay actually shows and log it
      let actualTitle = "";
      try {
        actualTitle = clean(
          await page.locator(`${overlaySelector} .text-heading-sm`).first().textContent()
        );
      } catch {}
      if (actualTitle && actualTitle !== expectedTitle) {
        throw new Error(
          `Stale overlay detected! Expected "${expectedTitle}" but got "${actualTitle}". Skipping.`
        );
      }
      console.log(`Warning: could not confirm title match, proceeding (actual: "${actualTitle}").`);
    }
  }

  await page.waitForTimeout(800);
}

async function expandSeeMore(page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const seeMore = page
        .locator("div.overflow-y-auto.fixed")
        .locator("text=/See more/i")
        .first();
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

    // scroll only a little each time so the feed loads naturally
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight * 0.9);
    });

    await page.waitForTimeout(1500);
  }

  return false;
}

async function scrapeOpenPost(page) {
  const overlay = page.locator("div.overflow-y-auto.fixed");

  let title = "";
  try {
    title = clean(
      await overlay.locator(".text-heading-sm").first().textContent()
    );
  } catch {}

  let author = "";
  try {
    author = clean(
      await overlay
        .locator(".c-PostAuthorData .text-label-md")
        .first()
        .textContent()
    );
  } catch {}

  let time = "";
  try {
    time = clean(
      await overlay
        .locator(".text-label-sm.text-dark-1b")
        .first()
        .textContent()
    );
  } catch {}

  // IMPORTANT FIX
  let fullText = "";

  try {
    // get ALL paragraphs inside lexical editor
    const paragraphs = await overlay
      .locator("[data-lexical-editor='true'] p")
      .allTextContents();

    fullText = paragraphs
      .map((x) => clean(x))
      .filter(Boolean)
      .join("\n\n");
  } catch {}

  // fallback
  if (!fullText) {
    try {
      fullText = clean(
        await overlay
          .locator("[data-lexical-editor='true']")
          .innerText()
      );
    } catch {}
  }

  // REMOVE title duplication
  if (title && fullText.startsWith(title)) {
    fullText = fullText.replace(title, "").trim();
  }

  // REMOVE creator junk
  fullText = fullText.replace(
    /^.*?(TechUprise|Creator).*?\d+\s*(m|h|d)\s*ago.*$/gim,
    ""
  );

  // REMOVE see more
  fullText = fullText.replace(/See more/gi, "");

  // clean spacing
  fullText = fullText.replace(/\n{3,}/g, "\n\n").trim();

  return { title, author, time, fullText };
}



(async () => {
  console.log("Connecting to Chrome...");
  const browser = await chromium.connectOverCDP("http://localhost:9222");
  const context = browser.contexts()[0];
  const page = await context.newPage();

  const scrapedPosts = loadScrapedPosts();

  await loadCommunityPage(page);

  let processed = 0;
const pendingMessages = loadPendingMessages();
for (let i = 0; ; i++) {
        console.log(`\n--- Processing card ${i + 1} ---`);

    try {
      // ── Step 1: Make sure overlay is fully closed before reading preview ──
      await closeOverlay(page);
      await page.waitForSelector(".c-MemberCard", { timeout: 10000 });
      await page.waitForTimeout(300);
      const ok = await ensureCardVisible(page, i);
if (!ok) {
  console.log(`Card ${i + 1} never loaded, skipping.`);
  continue;
}

      // ── Step 2: Read card preview (no click yet) ──
      const { previewTitle, previewBody, previewAuthor, previewTime } =
        await readCardPreview(page, i);

      if (!previewTitle) {
        console.log(`Card ${i + 1}: could not read title, skipping.`);
        continue;
      }


      
const ageMinutes = parseRelativeAgeMinutes(previewTime);

// STOP if older than 2 days
if (
  ageMinutes !== null &&
  ageMinutes > MAX_LOOKBACK_MINUTES
) {
  console.log(
    `Reached 2-day cutoff at "${previewTitle}" (${previewTime}).`
  );

  break;
}

// STOP if we reached already-scraped content
if (scrapedPosts.includes(previewTitle)) {
  console.log(`Already scraped: "${previewTitle}". Stopping.`);
  break;
}


      console.log(`Opening: "${previewTitle}"`);
      await ensureCardVisible(page, i);

      // ── Step 3: Open card and wait for the CORRECT overlay ──
      await openCardAndWaitForTitle(page, i, previewTitle);

      // ── Step 4: Expand "See more" ──
      await expandSeeMore(page);

      // ── Step 5: Scrape ──
      const { title, author, time, fullText } = await scrapeOpenPost(page);

      const finalTitle = title || previewTitle;
      const finalAuthor = author || previewAuthor;
      const finalTime = time || previewTime;

      console.log(`Scraped: "${finalTitle}"`);
      // SAVE CHECKPOINT IMMEDIATELY AFTER SCRAPE
if (!scrapedPosts.includes(finalTitle)) {
  scrapedPosts.push(finalTitle);
  saveScrapedPosts(scrapedPosts);
}

      // SAVE CHECKPOINT IMMEDIATELY
// SAVE CHECKPOINT IMMEDIATELY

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

👤 <b>Posted By:</b> Daily Jobs + Smart Apply

🕒 <b>Posted:</b> ${escapeHtml(getIndianTime())}

${location ? `📍 <b>Location:</b> ${escapeHtml(location)}\n` : ""}
${experience ? `💼 <b>Experience:</b> ${escapeHtml(experience)}\n` : ""}
${email ? `📧 <b>Contact:</b> ${escapeHtml(email)}\n` : ""}

━━━━━━━━━━━━━━━

${escapeHtml(formattedText).slice(0, 3200)}

━━━━━━━━━━━━━━━

🔥 <b>Daily Jobs + Smart Apply</b>
`.trim();

      
pendingMessages.push({
  message,
  previewTitle,   // was previewId
  finalTitle,
});
savePendingMessages(pendingMessages);



      console.log(`Saved: "${finalTitle}"`);
      processed++;
      if (processed >= MAX_POSTS) {
  console.log(`Reached MAX_POSTS limit (${MAX_POSTS}).`);
  break;
}

      // ── Step 6: Close overlay and wait for feed ──
      await closeOverlay(page);
      await page.waitForSelector(".c-MemberCard", { timeout: 15000 });
      await page.waitForTimeout(500);

    } catch (err) {
      console.log(`ERROR on card ${i + 1}:`, err.message);

      // Recovery
      try {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(2000);
        const overlayGone = await waitForOverlayGone(page, "div.overflow-y-auto.fixed", 5000);
        if (!overlayGone) {
          // Force remove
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
  
console.log("\nSending messages oldest → newest...");

// IMPORTANT:
// make a COPY before reversing
const messagesToSend = [...pendingMessages].reverse();

for (const item of messagesToSend) {
  console.log(`Sending: "${item.finalTitle}"`);

  const sent = await sendTelegramMessage(item.message);

  if (!sent) {
    console.log("Failed permanently. Keeping in queue.");
    continue;
  }
  if (!scrapedPosts.includes(item.finalTitle)) {
  scrapedPosts.push(item.finalTitle);
  saveScrapedPosts(scrapedPosts);
}

  // mark as scraped
 

  // REMOVE from queue after successful send
  const idx = pendingMessages.findIndex(
  (x) => x.previewTitle === item.previewTitle
);

  if (idx !== -1) {
    pendingMessages.splice(idx, 1);
    savePendingMessages(pendingMessages);
  }

  console.log(`Sent + removed from queue: "${item.finalTitle}"`);

  // small delay keeps Telegram order stable
  await page.waitForTimeout(2000);
}



  console.log(`\nDONE. Processed ${processed} new posts.`);
})();