import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { GitHubClient } from "./github-client.js";
import { CacheManager } from "./cache.js";

const GITHUB_USERNAME = process.env.GITHUB_USERNAME || "octocat"; // Default fallback
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

async function main() {
  // Initialize cache and GitHub client
  const cache = new CacheManager();
  const github = new GitHubClient(GITHUB_TOKEN, cache);

  const server = new Server(
    {
      name: "github-mcp-server",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // List available tools
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: "search_repos",
          description: "Search for repositories by username and query",
          inputSchema: {
            type: "object",
            properties: {
              username: {
                type: "string",
                description: "GitHub username to search repositories for",
                default: GITHUB_USERNAME,
              },
              query: {
                type: "string",
                description: "Search query for repositories",
                default: "language:javascript",
              },
            },
          },
        },
        {
          name: "get_repo_issues",
          description: "Get open issues for a repository",
          inputSchema: {
            type: "object",
            properties: {
              repo: {
                type: "string",
                description: "Repository in format 'owner/repo'",
              },
              state: {
                type: "string",
                description: "Issue state (open, closed, all)",
                default: "open",
              },
            },
          },
        },
        {
          name: "search_code",
          description: "Search code within a repository",
          inputSchema: {
            type: "object",
            properties: {
              repo: {
                type: "string",
                description: "Repository in format 'owner/repo'",
              },
              query: {
                type: "string",
                description: "Code search query",
              },
            },
          },
        },
      ],
    };
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;

    try {
      switch (name) {
        case "search_repos": {
          const username = (args as any).username || GITHUB_USERNAME;
          const query = (args as any).query || "language:javascript";
          const result = await github.searchRepos(username, query);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case "get_repo_issues": {
          const typedArgs = args as any;
          if (!typedArgs.repo) {
            throw new Error("Repository parameter is required");
          }
          const state = typedArgs.state || "open";
          const result = await github.getRepoIssues(typedArgs.repo, state);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        case "search_code": {
          const typedArgs = args as any;
          if (!typedArgs.repo || !typedArgs.query) {
            throw new Error("Both repository and query parameters are required");
          }
          const result = await github.searchCode(typedArgs.repo, typedArgs.query);
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      return {
        content: [
          {
            type: "text",
            text: `Error: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GitHub MCP Server started successfully");
}

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});