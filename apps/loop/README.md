# @quantm.io/loop

An agentic workflow engine for long-running workflows, exposed as an MCP server.

## Requirements

- Node.js 20 or later.

## Add it as an MCP server

Run it directly:

```sh
npx -y @quantm.io/loop@latest
```

OpenCode (`opencode.json`):

```json
{
  "mcp": {
    "quantm": {
      "type": "local",
      "command": ["npx", "-y", "@quantm.io/loop@latest"],
      "enabled": true
    }
  }
}
```

Claude Desktop or any stdio MCP client:

```json
{
  "mcpServers": {
    "quantm": {
      "command": "npx",
      "args": ["-y", "@quantm.io/loop@latest"]
    }
  }
}
```

The client starts the server in the project directory. The server speaks MCP over stdio.

## Tools

| Tool    | Purpose                                  |
| ------- | ---------------------------------------- |
| `loops` | Find a workflow by name.                 |
| `leap`  | Read one page of a workflow.             |
| `okfs`  | Read and extend an OKF knowledge bundle. |

## License

MIT. See [LICENSE](./LICENSE).
