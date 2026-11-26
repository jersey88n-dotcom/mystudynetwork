import { describe, expect, it } from "vitest";

import { handleGeminiChatRequest } from "@/server/gemini-chat";

describe("Universal AI Chat backend handler", () => {
  it("rejects non-POST methods with 405", async () => {
    const res = await handleGeminiChatRequest(
      new Request("http://localhost/api/gemini/chat", { method: "GET" }),
    );
    expect(res.status).toBe(405);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toContain("POST");
  });

  it("validates empty message arrays with 400", async () => {
    const res = await handleGeminiChatRequest(
      new Request("http://localhost/api/gemini/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [] }),
      }),
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBeTruthy();
  });

  it("returns explicit 503 JSON error when GEMINI_API_KEY is missing rather than faking replies", async () => {
    const prevKey = process.env["GEMINI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];
    try {
      const res = await handleGeminiChatRequest(
        new Request("http://localhost/api/gemini/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            roleId: "universal",
            stream: true,
            messages: [{ role: "user", text: "Explain Dijkstra's algorithm" }],
          }),
        }),
      );
      expect(res.status).toBe(503);
      const body = (await res.json()) as { error?: string };
      expect(body.error).toContain("GEMINI_API_KEY");
    } finally {
      if (prevKey !== undefined) process.env["GEMINI_API_KEY"] = prevKey;
    }
  });
});
