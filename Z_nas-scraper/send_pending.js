const fs = require("fs");
const axios = require("axios");
require("dotenv").config();

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const PENDING_FILE = "./pending_messages.json";

function loadPendingMessages() {
  if (!fs.existsSync(PENDING_FILE)) {
    fs.writeFileSync(PENDING_FILE, JSON.stringify([]));
  }

  return JSON.parse(
    fs.readFileSync(PENDING_FILE, "utf-8")
  );
}

function savePendingMessages(messages) {
  fs.writeFileSync(
    PENDING_FILE,
    JSON.stringify(messages, null, 2)
  );
}

async function sendTelegramMessage(text) {
  while (true) {
    try {
      await axios.post(
        `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`,
        {
          chat_id: TELEGRAM_CHAT_ID,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: false,
        }
      );

      return true;
    } catch (err) {
      const data = err?.response?.data;

      console.log(
        "Telegram Error:",
        data || err.message
      );

      // RATE LIMIT
      if (
        data?.error_code === 429 &&
        data?.parameters?.retry_after
      ) {
        const waitSeconds =
          data.parameters.retry_after;

        console.log(
          `Rate limited. Waiting ${waitSeconds}s...`
        );

        await new Promise((resolve) =>
          setTimeout(
            resolve,
            (waitSeconds + 1) * 1000
          )
        );

        continue;
      }

      return false;
    }
  }
}

(async () => {
  console.log(
    "📨 Sending pending Telegram messages..."
  );

  const pendingMessages = loadPendingMessages();

  if (!pendingMessages.length) {
    console.log("No pending messages.");
    return;
  }

  // oldest → newest
  const messagesToSend = [...pendingMessages].reverse();

  for (const item of messagesToSend) {
    console.log(
      `Sending: "${item.finalTitle}"`
    );

    const sent = await sendTelegramMessage(
      item.message
    );

    if (!sent) {
      console.log(
        `Failed: "${item.finalTitle}"`
      );
      continue;
    }

    // remove from pending queue
    const idx = pendingMessages.findIndex(
      (x) =>
        x.finalTitle === item.finalTitle
    );

    if (idx !== -1) {
      pendingMessages.splice(idx, 1);

      savePendingMessages(
        pendingMessages
      );
    }

    console.log(
      `✅ Sent: "${item.finalTitle}"`
    );

    // avoid Telegram spam/rate issues
    await new Promise((resolve) =>
      setTimeout(resolve, 2000)
    );
  }

  console.log("🎉 Done sending pending messages.");
})();