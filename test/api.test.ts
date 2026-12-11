import { afterEach, describe, expect, it, vi } from "vitest";
import { api, failureMessage, postBytes } from "../lib/api";

afterEach(() => vi.unstubAllGlobals());

const respond = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

describe("failureMessage", () => {
  it("says how long to wait when the backend rate limits", () => {
    expect(failureMessage(429, { error: "rate_limited", retry_after_secs: 42 })).toBe("Too many requests. Try again in 42 seconds.");
    expect(failureMessage(429, {})).toBe("Too many requests. Try again in a few seconds.");
  });
  it("gives the request id of an internal error so it can be traced", () => {
    expect(failureMessage(500, { error: "internal_error", request_id: "9f2c" })).toBe("the backend hit an internal error (request id 9f2c)");
    expect(failureMessage(500, { error: "internal_error" })).toBe("the backend hit an internal error");
  });
  it("prefers the backend's own message, then the status", () => {
    expect(failureMessage(422, { error: "document SHA-256 abc does not match the on-chain hash" })).toBe("document SHA-256 abc does not match the on-chain hash");
    expect(failureMessage(502, {})).toBe("the backend answered HTTP 502");
  });
});

describe("api and postBytes", () => {
  it("returns the parsed body on success", async () => {
    respond(200, { ok: true });
    expect(await api("/network")).toEqual({ ok: true });
  });
  it("throws the readable message on a rejection", async () => {
    respond(429, { error: "rate_limited", retry_after_secs: 7 });
    await expect(postBytes("/documents/hash", "x")).rejects.toThrow("Too many requests. Try again in 7 seconds.");
  });
  it("sends the bytes as given, with the filename in the query", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await postBytes("/agreements/1/document", "bytes", { filename: "a b.pdf" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/v1/agreements/1/document?filename=a+b.pdf");
    expect(init).toMatchObject({ method: "POST", body: "bytes" });
    expect(init.headers).toMatchObject({ "content-type": "application/octet-stream" });
  });
});
