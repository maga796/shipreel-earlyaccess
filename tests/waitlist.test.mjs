import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../app/api/waitlist/route.ts";

function request(body, origin = "https://shipreelr.example") {
  return new Request("https://shipreelr.example/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(body),
  });
}

test("waitlist integration with mocked Brevo", async (context) => {
  const originalKey = process.env.BREVO_API_KEY;
  const originalList = process.env.BREVO_LIST_ID;
  process.env.BREVO_API_KEY = "test-key-not-a-real-secret";
  process.env.BREVO_LIST_ID = "3";
  context.after(() => {
    if (originalKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = originalKey;
    if (originalList === undefined) delete process.env.BREVO_LIST_ID;
    else process.env.BREVO_LIST_ID = originalList;
  });

  await context.test(
    "creates and updates contacts without resetting unsubscribe status",
    async (t) => {
      const provider = t.mock.method(
        globalThis,
        "fetch",
        async (url, options) => {
          assert.equal(url, "https://api.brevo.com/v3/contacts");
          assert.equal(
            options.headers["api-key"],
            "test-key-not-a-real-secret",
          );
          assert.equal(options.method, "POST");
          assert.equal(options.cache, "no-store");
          assert.ok(options.signal instanceof AbortSignal);
          const body = JSON.parse(options.body);
          assert.deepEqual(body, {
            email: "builder@example.com",
            attributes: { SHIPREELR_ROLE: "App builder" },
            listIds: [3],
            updateEnabled: true,
          });
          return new Response(null, {
            status: provider.mock.callCount() === 1 ? 201 : 204,
          });
        },
      );
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await POST(
          request({ email: " Builder@Example.com ", role: "App builder" }),
        );
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { success: true });
      }
      assert.equal(provider.mock.callCount(), 2);
    },
  );

  await context.test(
    "rejects invalid input without calling Brevo",
    async (t) => {
      const provider = t.mock.method(globalThis, "fetch", () => {
        throw new Error("Unexpected network call");
      });
      for (const body of [
        null,
        [],
        {},
        { email: "bad", role: "Agency" },
        { email: "a@example.com", role: "admin" },
      ]) {
        assert.equal((await POST(request(body))).status, 400);
      }
      assert.equal(provider.mock.callCount(), 0);
    },
  );

  await context.test(
    "rejects cross-origin and non-JSON submissions",
    async () => {
      assert.equal(
        (
          await POST(
            request(
              { email: "a@example.com", role: "Agency" },
              "https://other.example",
            ),
          )
        ).status,
        403,
      );
      const plainRequest = new Request(
        "https://shipreelr.example/api/waitlist",
        { method: "POST", body: "hello" },
      );
      assert.equal((await POST(plainRequest)).status, 415);
    },
  );

  await context.test(
    "rejects malformed JSON and oversized bodies",
    async () => {
      const malformed = new Request("https://shipreelr.example/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      });
      assert.equal((await POST(malformed)).status, 400);
      assert.equal(
        (await POST(request({ email: "x".repeat(5000), role: "Agency" })))
          .status,
        400,
      );
    },
  );

  await context.test("rejects missing configuration", async () => {
    delete process.env.BREVO_LIST_ID;
    try {
      assert.equal(
        (await POST(request({ email: "a@example.com", role: "Agency" })))
          .status,
        503,
      );
    } finally {
      process.env.BREVO_LIST_ID = "3";
    }
  });

  await context.test(
    "does not expose provider errors or report false success",
    async (t) => {
      t.mock.method(
        globalThis,
        "fetch",
        async () => new Response("private provider data", { status: 401 }),
      );
      const response = await POST(
        request({ email: "a@example.com", role: "Marketer" }),
      );
      assert.equal(response.status, 502);
      assert.equal(
        await response.text(),
        JSON.stringify({ error: "Couldn't save your email. Try again." }),
      );
    },
  );

  await context.test("handles provider throttling", async (t) => {
    t.mock.method(
      globalThis,
      "fetch",
      async () => new Response(null, { status: 429 }),
    );
    assert.equal(
      (await POST(request({ email: "a@example.com", role: "Agency" }))).status,
      429,
    );
  });

  await context.test("handles timeout or transport failure", async (t) => {
    t.mock.method(globalThis, "fetch", async () => {
      throw new Error("Private transport details");
    });
    assert.equal(
      (await POST(request({ email: "a@example.com", role: "Agency" }))).status,
      502,
    );
  });
});
