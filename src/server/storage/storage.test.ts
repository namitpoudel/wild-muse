import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.STORAGE_DRIVER;
});

it("creates a missing Supabase bucket (public for photos) and retries the upload", async () => {
  process.env.STORAGE_DRIVER = "supabase";
  process.env.SUPABASE_URL = "https://abc.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "srk";
  const calls: string[] = [];
  let bucketExists = false;
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push(`${init.method} ${url.replace("https://abc.supabase.co", "")}`);
    if (url.endsWith("/storage/v1/bucket")) {
      bucketExists = true;
      expect(JSON.parse(String(init.body)).public).toBe(true);
      return new Response("{}", { status: 200 });
    }
    if (!bucketExists) return new Response(JSON.stringify({ statusCode: "404", error: "Bucket not found" }), { status: 400 });
    return new Response("{}", { status: 200 });
  });
  const { putObject } = await import("@/server/storage");
  const r = await putObject("products/p1/2026-11/x.webp", Buffer.from("img"), "image/webp", "public");
  expect(r.url).toBe("https://abc.supabase.co/storage/v1/object/public/media/products/p1/2026-11/x.webp");
  expect(calls).toEqual([
    "POST /storage/v1/object/media/products/p1/2026-11/x.webp",
    "POST /storage/v1/bucket",
    "POST /storage/v1/object/media/products/p1/2026-11/x.webp",
  ]);
});
