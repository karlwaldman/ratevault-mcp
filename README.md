# ratevault-mcp

MCP server for [RateVault.ai](https://ratevault.ai) -- LTL carrier rate sheet extraction and comparison.

This server provides tools to parse LTL freight rate sheet PDFs, list carriers, retrieve carrier data, and compare accessorial fees across carriers through the [Model Context Protocol](https://modelcontextprotocol.io/).

## Tools

| Tool                   | Description                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| `parse_rate_sheet`     | Extract structured pricing data (accessorials, lane rates, fuel surcharges) from an LTL carrier rate sheet PDF |
| `list_carriers`        | List all available carriers with their extracted documents                                                     |
| `get_carrier`          | Get detailed extracted data for a specific carrier                                                             |
| `compare_accessorials` | Compare a specific accessorial fee across all carriers                                                         |

## Setup

### Get an API Key

Sign up at [ratevault.ai](https://ratevault.ai) to get your API key.

### Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS or `%APPDATA%\Claude\claude_desktop_config.json` on Windows):

```json
{
  "mcpServers": {
    "ratevault": {
      "command": "npx",
      "args": ["-y", "ratevault-mcp"],
      "env": {
        "RATEVAULT_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Cursor

Add to your Cursor MCP settings (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "ratevault": {
      "command": "npx",
      "args": ["-y", "ratevault-mcp"],
      "env": {
        "RATEVAULT_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add ratevault -- npx -y ratevault-mcp
```

Then set the environment variable:

```bash
export RATEVAULT_API_KEY="your-api-key-here"
```

## Environment Variables

| Variable            | Required | Description                                                        |
| ------------------- | -------- | ------------------------------------------------------------------ |
| `RATEVAULT_API_KEY` | Yes      | Your RateVault API key                                             |
| `RATEVAULT_API_URL` | No       | Override the API base URL (defaults to `https://api.ratevault.ai`) |

## Example Prompts

Once connected, you can ask your AI assistant things like:

- "Parse this rate sheet PDF and show me the accessorial fees" (attach or provide path to PDF)
- "List all available LTL carriers"
- "Show me XPO's rate data"
- "Compare liftgate delivery fees across all carriers"
- "What does Estes charge for residential delivery vs ODFL?"
- "Show me fuel surcharge tables for FedEx Freight"

## Development

```bash
git clone https://github.com/karlwaldman/ratevault-mcp.git
cd ratevault-mcp
npm install
npm run build
npm start
```

## License

MIT
