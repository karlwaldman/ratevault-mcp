import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.resolve(__dirname, "..", "dist", "index.js");

function sendJsonRpc(child, msg) {
  child.stdin.write(JSON.stringify(msg) + "\n");
}

test("ratevault-mcp initializes and lists all 4 LTL tools over stdio", async () => {
  const child = spawn(process.execPath, [ENTRY], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, RATEVAULT_API_KEY: "" },
  });

  const responses = [];
  let buf = "";

  const waitForCount = (count, timeoutMs = 5000) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Timed out waiting for ${count} responses; got ${responses.length}`)),
        timeoutMs,
      );
      const check = () => {
        if (responses.length >= count) {
          clearTimeout(timer);
          resolve();
        }
      };
      child.stdout.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          responses.push(JSON.parse(line));
        }
        check();
      });
      check();
    });

  try {
    sendJsonRpc(child, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "smoke-test", version: "1.0.0" },
      },
    });
    await waitForCount(1);

    assert.equal(responses[0].id, 1);
    assert.equal(responses[0].result.serverInfo.name, "ratevault");

    sendJsonRpc(child, {
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    sendJsonRpc(child, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    await waitForCount(2);

    const toolNames = responses[1].result.tools.map((t) => t.name).sort();
    assert.deepEqual(toolNames, [
      "compare_accessorials",
      "get_carrier",
      "list_carriers",
      "parse_rate_sheet",
    ]);
  } finally {
    child.kill();
  }
});
