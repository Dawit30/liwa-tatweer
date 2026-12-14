/** Minimal Telegram Bot API client (fetch only). */

const base = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

export type InlineButton = { text: string; callback_data: string };
export type Keyboard = InlineButton[][];

export async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${base()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method}: ${json.description}`);
  return json.result;
}

export const send = (chat_id: number, text: string, keyboard?: Keyboard) =>
  tg<{ message_id: number }>("sendMessage", {
    chat_id,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(keyboard && { reply_markup: { inline_keyboard: keyboard } }),
  });

/** Replace the text and buttons of a message the bot sent (falls back to a new message). */
export async function editOrSend(chat_id: number, message_id: number | undefined, text: string, keyboard?: Keyboard) {
  if (message_id) {
    try {
      return await tg("editMessageText", {
        chat_id,
        message_id,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        reply_markup: { inline_keyboard: keyboard ?? [] },
      });
    } catch {
      /* too old, unchanged or deleted: send a fresh one */
    }
  }
  return send(chat_id, text, keyboard);
}

/** Drop the buttons from a message so a decision can't be tapped twice. */
export const clearButtons = (chat_id: number, message_id: number) =>
  tg("editMessageReplyMarkup", { chat_id, message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});

export const typing = (chat_id: number, action = "typing") => tg("sendChatAction", { chat_id, action }).catch(() => {});

const MIME: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  oga: "audio/ogg", // Telegram voice notes
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
};

/** Downloads a file the farmer sent. The file URL contains the bot token, so it never leaves the server. */
export async function download(file_id: string): Promise<{ bytes: Buffer; mime: string }> {
  const { file_path } = await tg<{ file_path: string }>("getFile", { file_id });
  const res = await fetch(`https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file_path}`);
  if (!res.ok) throw new Error(`Telegram file download: ${res.status}`);
  const ext = file_path.split(".").pop()?.toLowerCase() ?? "";
  const mime = MIME[ext] ?? "image/jpeg";
  return { bytes: Buffer.from(await res.arrayBuffer()), mime };
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
