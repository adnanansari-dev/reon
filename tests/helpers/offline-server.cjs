// Count and block global fetch before Next wraps it. IPC exposes only counts
// and correlation IDs, never request arguments. Each child has its own count.
// Covers the current SDK fetch transport, not http.request, sockets, imported
// undici clients, browser requests or every possible network transport.
let attempts = 0;
globalThis.fetch = async () => {
  attempts++;
  throw new Error("Outbound fetch is disabled in the HTTP regression server.");
};

process.on("message", message => {
  if (message?.type === "vetmate:fetch-count" && Number.isSafeInteger(message.id)) {
    process.send?.({ type: "vetmate:fetch-count", id: message.id, attempts });
  }
});
