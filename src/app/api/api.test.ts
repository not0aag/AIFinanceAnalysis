import { describe, expect, it } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as transactionsGet, POST as transactionsPost } from "@/app/api/transactions/route";
import { GET as usersGet } from "@/app/api/users/route";
import { POST as chatPost } from "@/app/api/ai/chat/route";

describe("api routes", () => {
  it("reports demo mode with no secrets", async () => {
    const response = await healthGet();
    const body = await response.json();
    expect(body.demoMode).toBe(true);
    expect(body.openaiConfigured).toBe(false);
  });

  it("refuses unauthenticated ledger access in demo/server-safe mode", async () => {
    const list = await transactionsGet();
    expect(list.status).toBe(401);
    const created = await transactionsPost(
      new Request("http://localhost/api/transactions", {
        method: "POST",
        body: JSON.stringify({ userId: "someone-else", amountCents: 100 }),
      }),
    );
    expect(created.status).toBe(401);
    const users = await usersGet();
    expect(users.status).toBe(401);
  });

  it("answers chat locally without an API key", async () => {
    const response = await chatPost(
      new Request("http://localhost/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "How can I save more?" }),
      }),
    );
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.source).toBe("local");
    expect(body.content.length).toBeGreaterThan(10);
  });
});
