#!/usr/bin/env node

/**
 * RateVault.ai MCP Server
 *
 * A standalone MCP server that wraps the RateVault REST API.
 *
 * Tools:
 *   - parse_rate_sheet: Extract structured data from a PDF file
 *   - list_carriers: List available carriers with extracted documents
 *   - get_carrier: Get carrier details and extracted data
 *   - compare_accessorials: Compare accessorial fees across carriers
 *
 * Configuration:
 *   Set RATEVAULT_API_KEY environment variable with your API key.
 *   Get one at https://ratevault.ai
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync, existsSync } from "fs";

const API_BASE = process.env.RATEVAULT_API_URL || "https://api.ratevault.ai";
const API_KEY = process.env.RATEVAULT_API_KEY || "";

async function apiRequest(
  path: string,
  options: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

const server = new McpServer({
  name: "ratevault",
  version: "0.1.0",
});

// Tool: Parse a rate sheet PDF
server.tool(
  "parse_rate_sheet",
  "Extract structured pricing data from an LTL carrier rate sheet PDF. Returns accessorials, lane rates, fuel surcharges, and document metadata. Requires RATEVAULT_API_KEY.",
  {
    file_path: z.string().describe("Absolute path to the PDF file to parse"),
    carrier_hint: z
      .string()
      .optional()
      .describe("Optional carrier name hint to improve extraction accuracy"),
  },
  async ({ file_path, carrier_hint }) => {
    if (!API_KEY) {
      return {
        content: [
          {
            type: "text" as const,
            text: "Error: RATEVAULT_API_KEY environment variable is not set. Get an API key at https://ratevault.ai",
          },
        ],
      };
    }

    if (!existsSync(file_path)) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error: File not found: ${file_path}`,
          },
        ],
      };
    }

    const pdfBytes = readFileSync(file_path);
    const base64Pdf = pdfBytes.toString("base64");
    const fileName = file_path.split("/").pop() || "upload.pdf";

    try {
      const { ok, status, data } = await apiRequest("/v1/parse", {
        method: "POST",
        body: JSON.stringify({
          file: base64Pdf,
          file_name: fileName,
          carrier_hint: carrier_hint,
        }),
      });

      if (!ok) {
        const errorMsg =
          data && typeof data === "object" && "error" in data
            ? (data as { error: string }).error
            : `API returned status ${status}`;
        return {
          content: [{ type: "text" as const, text: `Error: ${errorMsg}` }],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed";
      return {
        content: [{ type: "text" as const, text: `Error: ${message}` }],
      };
    }
  },
);

// Tool: List available carriers
server.tool(
  "list_carriers",
  "List all available LTL carriers with their extracted documents.",
  {},
  async () => {
    try {
      const { ok, status, data } = await apiRequest("/v1/carriers");

      if (!ok) {
        const errorMsg =
          data && typeof data === "object" && "error" in data
            ? (data as { error: string }).error
            : `API returned status ${status}`;
        return {
          content: [{ type: "text" as const, text: `Error: ${errorMsg}` }],
        };
      }

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data, null, 2) },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed";
      return {
        content: [{ type: "text" as const, text: `Error: ${message}` }],
      };
    }
  },
);

// Tool: Get carrier data
server.tool(
  "get_carrier",
  "Get detailed extracted data for a specific carrier, including all accessorials, lane rates, and fuel surcharges.",
  {
    carrier_slug: z
      .string()
      .describe(
        "Carrier slug (e.g. 'xpo', 'estes', 'odfl', 'saia', 'fedex', 'tforce')",
      ),
    document_slug: z
      .string()
      .optional()
      .describe("Specific document slug, or omit for all documents"),
  },
  async ({ carrier_slug, document_slug }) => {
    try {
      let path = `/v1/carriers/${encodeURIComponent(carrier_slug)}`;
      if (document_slug) {
        path += `?document=${encodeURIComponent(document_slug)}`;
      }

      const { ok, status, data } = await apiRequest(path);

      if (!ok) {
        const errorMsg =
          data && typeof data === "object" && "error" in data
            ? (data as { error: string }).error
            : `API returned status ${status}`;
        return {
          content: [{ type: "text" as const, text: `Error: ${errorMsg}` }],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed";
      return {
        content: [{ type: "text" as const, text: `Error: ${message}` }],
      };
    }
  },
);

// Tool: Compare accessorials
server.tool(
  "compare_accessorials",
  "Compare a specific accessorial fee (e.g. 'Liftgate Delivery', 'Residential Delivery') across all carriers.",
  {
    service_name: z
      .string()
      .describe(
        "Accessorial service name to compare (e.g. 'Liftgate Delivery', 'Residential Delivery', 'Inside Delivery')",
      ),
  },
  async ({ service_name }) => {
    try {
      const { ok, status, data } = await apiRequest(
        `/v1/carriers/compare-accessorials?service=${encodeURIComponent(service_name)}`,
      );

      if (!ok) {
        const errorMsg =
          data && typeof data === "object" && "error" in data
            ? (data as { error: string }).error
            : `API returned status ${status}`;
        return {
          content: [{ type: "text" as const, text: `Error: ${errorMsg}` }],
        };
      }

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data, null, 2) },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Request failed";
      return {
        content: [{ type: "text" as const, text: `Error: ${message}` }],
      };
    }
  },
);

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
