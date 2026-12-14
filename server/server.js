// MCP Wire Lab — Step 1: a "hello" MCP server over stdio.
// One server, one tool, one transport. Nothing else yet.

import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

// 1. The SERVER: its name + version are sent to every client during the
//    handshake (the "initialize" message), so clients know who they're talking to.
const server = new McpServer({ name: "reading-list", version: "0.1.0" });

// A tiny in-memory "database". Step 3 turns this into a real reading list.
const SHELF = {
  curious:  { title: "The Selfish Gene", author: "Richard Dawkins" },
  cozy:     { title: "A Man Called Ove", author: "Fredrik Backman" },
  ambitious:{ title: "Atomic Habits", author: "James Clear" },
};

// 2. A TOOL: a named action the AI may call. Three parts:
//    - name             -> what the model asks for ("recommend_book")
//    - description      -> how the model decides WHEN to use it (write it for the model!)
//    - inputSchema      -> the arguments it must send; the SDK turns this Zod
//                          schema into JSON Schema and validates every call for you.
server.registerTool(
  "recommend_book",
  {
    title: "Recommend a book",
    description: "Suggest one book that fits the reader's current mood.",
    inputSchema: z.object({
      mood: z.enum(["curious", "cozy", "ambitious"]).describe("How the reader feels right now"),
    }),
  },
  // 3. The HANDLER: plain JS that runs on YOUR machine when the tool is called.
  //    It returns "content" blocks — here, one block of text.
  async ({ mood }) => {
    const book = SHELF[mood];
    console.error(`[server] recommend_book called with mood=${mood}`); // stderr only!
    return {
      content: [{ type: "text", text: `Try "${book.title}" by ${book.author}.` }],
    };
  }
);

// 4. The TRANSPORT: how bytes travel. stdio = the client starts this file as a
//    child process and they talk through stdin/stdout, one JSON message per line.
//    RULE: stdout belongs to the protocol. Never console.log() in a stdio server —
//    it would corrupt the wire. Use console.error() (stderr) for your own logs.
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[server] reading-list MCP server running on stdio");
