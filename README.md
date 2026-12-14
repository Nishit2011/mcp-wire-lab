# MCP Wire Lab — Step 1: Hello server over stdio

## The problem this step solves
An AI app (Claude Desktop, an IDE, your own agent) wants to use abilities that live
somewhere else: your files, your database, your reading list. Before MCP, every app
wrote its own custom glue for every tool. MCP is one shared plug shape. If you build
a **server** once, any MCP **host** can plug it in.

In this step you build the smallest useful MCP server: **one server, one tool, one
transport (stdio)**. Then you poke it with the official **MCP Inspector**, which
plays the role of a client so you can see the protocol before writing your own.

## Analogy in simple words
Think of a **restaurant kitchen with a menu**.
- The **server** is the kitchen. It can cook a few dishes, and nothing else.
- A **tool** is one dish on the menu. The menu says its name, what it is (description)
  and what you must tell the kitchen (input schema: "mood: curious, cozy or ambitious").
- The **client** is the waiter who reads the menu and passes orders in. Today the
  Inspector is the waiter; in Step 5 you write your own.
- The **transport** is how orders get to the kitchen. **stdio** is a private
  intercom: the waiter starts the kitchen as a child process and they talk through
  its stdin/stdout, one JSON message per line.
- The golden rule of the intercom: **only orders go on it**. If the cook shouts
  chatter into it (`console.log`), the waiter hears garbage. Chatter goes on the
  side channel, stderr (`console.error`).

## Folder layout after Step 1
```
mcp-wire-lab/
├── .gitignore
└── server/
    ├── package.json
    └── src/
        └── server.js
```
(`client/` and `web/` arrive in later steps.)

## What each file does
| File | Purpose | How it serves the end goal |
|---|---|---|
| `server/src/server.js` | The MCP server. Creates `McpServer`, registers the `recommend_book` tool with a Zod input schema, connects a `StdioServerTransport`. | This is the "kitchen" every later step talks to. Step 3 grows the menu, Step 4 adds resources and prompts, Step 7 serves the same server over HTTP. |
| `server/package.json` | ESM (`"type": "module"`), the two dependencies, and two scripts: `start` and `inspect`. | `npm run inspect` becomes your one-command test bench for every step. |
| `.gitignore` | Keeps `node_modules/` and `.env` out of git. | The API key you add in Step 6 never reaches GitHub. |

### The packages
- **`@modelcontextprotocol/server`** (v2.5): the official MCP server library. v2 is now
  the stable line and splits the old `@modelcontextprotocol/sdk` into separate
  `server` and `client` packages. Blog note: "I used the current v2 SDK."
- **`zod`** (v4): describes tool inputs. The SDK turns the Zod schema into JSON Schema
  (what the model sees) and validates every call before your handler runs.
- **MCP Inspector** (run with `npx`, nothing to install): the official debugging client.

## Commands
First check Node: `node -v`. The server only needs Node 20+, but the **current MCP
Inspector (v2) needs Node 22.23.4+ or 24.22.1+**. If yours is older, upgrade
(`nvm install 24 && nvm use 24`, or the installer from nodejs.org). That's the
cleanest path. Fallback: use the old Inspector with
`npx @modelcontextprotocol/inspector@v1-latest node src/server.js`.

```bash
# 1. Create the project
mkdir mcp-wire-lab && cd mcp-wire-lab
git init
mkdir -p server/src
printf 'node_modules/\n.env\n*.log\n' > .gitignore

# 2. Set up the server package
cd server
npm init -y
npm pkg set type=module
npm install @modelcontextprotocol/server zod
npm pkg set scripts.start="node src/server.js" scripts.inspect="npx @modelcontextprotocol/inspector node src/server.js"

# 3. Copy server.js from this folder into server/src/server.js
#    (or replace server/package.json with the one here, then npm install)

# 4. Run it once by itself
npm start
#  -> prints "[server] reading-list MCP server running on stdio" and waits.
#     It is waiting for JSON on stdin. Press Ctrl+C to stop.
```
`npm start` looks like it "does nothing". That is correct: a stdio server never
listens on a port. It just waits for a client to talk to it on stdin.

## Test it with the MCP Inspector
```bash
npm run inspect
```
1. The terminal prints a banner with a link to http://localhost:6274 (the link carries
   a one-time token). Open it if the browser doesn't open by itself. The Inspector
   already knows the target: transport **stdio**, command `node src/server.js`.
2. Click **Connect**. You should see the server's name and version: `reading-list 0.1.0`.
3. Open the **Tools** tab and pick `recommend_book` from the list. Notice the form for
   `mood` was built from your Zod schema.
4. Choose `cozy` and run the tool → `Try "A Man Called Ove" by Fredrik Backman.`
5. Open the **Protocol** tab (the message log). You will see `initialize`,
   `tools/list` and `tools/call`. Click each one to see the raw JSON request and
   response. These are the exact messages Step 2 will send by hand.
   (Button and tab names can shift a little between Inspector releases; the three
   method names will not.)

Quick check without a browser (CLI mode):
```bash
npx @modelcontextprotocol/inspector --cli node src/server.js --method tools/list
npx @modelcontextprotocol/inspector --cli node src/server.js --method tools/call --tool-name recommend_book --tool-arg mood=curious
```

## Three experiments (2 minutes, worth it)
1. **See validation for free.** Send a mood the schema doesn't allow. The quickest
   way is the CLI: `--tool-arg mood=sad`. You get `isError: true` with
   "Invalid option: expected one of curious|cozy|ambitious". You wrote no validation
   code; the schema did it. And the error is a *result the model can read*, not a crash.
2. **See the handshake.** In the Protocol tab, open `initialize`. The server answers
   with `serverInfo` (name, version) and `capabilities: { tools: {...} }`. That is
   the server saying "I have a menu of tools". Step 2 is all about this.
3. **Watch stderr.** In the Inspector's server log / stderr area you'll see
   `[server] recommend_book called with mood=cozy`. That came from `console.error`.
   Now you know where your debug logs go in a stdio server.

## Done when
- `npm run inspect` → Connect → `recommend_book` returns a book.
- The Protocol tab shows `initialize`, `tools/list`, `tools/call`.
- Optional: screenshot the Inspector with the tool result and the Protocol tab open
  (first blog image), plus 2 or 3 lines of notes on "stdout is the wire".

## Demo angle (for the 60–90 s video later)
"This is the whole server: ~40 lines. One menu item, a schema, a handler. Any MCP
app on the planet can now use it." Step 10 shows the payoff: the same file plugged
into Claude Desktop.
