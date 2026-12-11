import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const CHAT_URL = "https://chatgpt.com/backend-api/codex/responses";
const TOKEN_URL = "https://auth.openai.com/oauth/token";
const CODEX_CLIENT_ID = "app_EMoamEEZ73f0CkXaXp7hrann";

interface AuthFile {
  tokens: {
    access_token: string;
    refresh_token: string;
    id_token?: string;
    account_id?: string;
  };
  last_refresh?: string;
  [key: string]: unknown;
}

interface CodexToken {
  accessToken: string;
  accountId: string;
}

let cached: CodexToken | undefined;

function jwtExp(token: string) {
  try {
    const part = token.split(".")[1] ?? "";
    return JSON.parse(Buffer.from(part, "base64url").toString()).exp ?? 0;
  } catch {
    return 0;
  }
}

const now = () => Math.floor(Date.now() / 1000);

async function getCodexToken(): Promise<CodexToken> {
  if (cached && jwtExp(cached.accessToken) > now() + 60) return cached;

  const path =
    process.env.CODEX_AUTH_FILE || join(homedir(), ".codex", "auth.json");
  const auth: AuthFile = JSON.parse(await readFile(path, "utf8"));
  if (!auth.tokens?.access_token) {
    throw new Error("Codex auth file has no access token");
  }

  if (jwtExp(auth.tokens.access_token) <= now() + 60) {
    if (!auth.tokens.refresh_token) {
      throw new Error(
        "Codex access token expired and auth file has no refresh token",
      );
    }
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_id: CODEX_CLIENT_ID,
        grant_type: "refresh_token",
        refresh_token: auth.tokens.refresh_token,
        scope: "openid profile email",
      }),
    });
    if (!response.ok) {
      throw new Error(`Codex token refresh failed: ${response.status}`);
    }
    const refreshed = await response.json();
    if (!refreshed.access_token) {
      throw new Error("Codex refresh response has no access token");
    }
    auth.tokens.access_token = refreshed.access_token;
    if (refreshed.refresh_token) auth.tokens.refresh_token = refreshed.refresh_token;
    if (refreshed.id_token) auth.tokens.id_token = refreshed.id_token;
    auth.last_refresh = new Date().toISOString();
    await writeFile(path, `${JSON.stringify(auth, null, 2)}\n`);
  }

  cached = {
    accessToken: auth.tokens.access_token,
    accountId: auth.tokens.account_id ?? "",
  };
  return cached;
}

/** Collect `output_text` deltas from a Responses SSE stream. */
async function readOutputText(response: Response) {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let index: number;
    while ((index = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      let event: any;
      try {
        event = JSON.parse(data);
      } catch {
        continue;
      }
      if (event.type === "response.output_text.delta") {
        text += event.delta ?? "";
      } else if (event.type === "response.failed" || event.type === "error") {
        const error = event.response?.error ?? event.error ?? event;
        throw new Error(`Codex request failed: ${error.message ?? JSON.stringify(error)}`);
      }
    }
  }
  if (!text) throw new Error("Codex response had no text");
  return text;
}

export interface StructuredRequest {
  name: string;
  instructions: string;
  input: string;
  schema: Record<string, unknown>;
}

/** Run a structured-output Responses call with the Codex (ChatGPT) login. */
export async function codexStructured<T>(request: StructuredRequest): Promise<T> {
  const token = await getCodexToken();
  const headers: Record<string, string> = {
    "content-type": "application/json",
    authorization: `Bearer ${token.accessToken}`,
    "openai-beta": "responses=experimental",
    originator: "codex_cli_rs",
  };
  if (token.accountId) headers["chatgpt-account-id"] = token.accountId;

  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.CODEX_MODEL || "gpt-6-luna",
      instructions: request.instructions,
      input: [
        { role: "user", content: [{ type: "input_text", text: request.input }] },
      ],
      text: {
        format: {
          type: "json_schema",
          name: request.name,
          schema: request.schema,
          strict: true,
        },
      },
      reasoning: { effort: "none" },
      store: false,
      stream: true,
    }),
  });
  if (!response.ok) {
    const body = (await response.text()).slice(0, 300);
    throw new Error(`Codex returned ${response.status}: ${body}`);
  }
  return JSON.parse(await readOutputText(response));
}
