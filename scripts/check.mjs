#!/usr/bin/env node
// Ask Vantarix about one transaction. Exit code 0 = ALLOW, 1 = do not sign.
const args = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((p) => p.trim().split(/\s+/)));
const base = (process.env.VANTARIX_URL || "https://vantarix-service.onrender.com").replace(/\/+$/, "");
const key = process.env.VANTARIX_AGENT_KEY || "";

function finish(verdict) {
  console.log(JSON.stringify(verdict, null, 2));
  process.exitCode = verdict.decision === "ALLOW" ? 0 : 1;
}
const closed = (reason) => finish({ decision: "BLOCK", reason, failedClosed: true });

if (!key) closed("VANTARIX_AGENT_KEY is not set");
else if (!args.to) closed("--to is required");
else {
  try {
    const res = await fetch(base + "/v1/check", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        agentId: process.env.VANTARIX_AGENT_ID || "skill-agent",
        to: args.to,
        value: args.value || "0",
        data: args.data || "0x",
        ...(args.from ? { from: args.from } : {}),
      }),
      signal: AbortSignal.timeout(Number(process.env.VANTARIX_TIMEOUT_MS || 5000)),
    });
    const got = await res.json().catch(() => null);
    if (got && (got.decision === "BLOCK" || (got.decision === "ALLOW" && res.ok))) finish(got);
    else closed("service answered " + res.status + " without a decision");
  } catch {
    closed("service could not be reached in time");
  }
}
