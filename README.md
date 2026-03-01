# Economic Analyst Agent

An AI agent powered by Claude Agent SDK that answers questions about German economic statistics and data.

## Features

- 💬 Multi-turn conversation with context memory
- 📊 Analyzes economic data from PDF documents
- 🎯 Structured markdown responses with source citations
- 💾 Save analysis reports as markdown files
- 🔄 Real-time streaming responses via WebSocket
- 🧪 Evaluation suite for testing capabilities

## Setup

```bash
npm install
```

## Usage

### Development (with web playground)
```bash
npm run dev
```

This starts a local server at `http://localhost:3000` with an interactive web UI.

### Run Evaluations
```bash
npm run evals
```

## Project Structure

```
src/
├── index.ts     # Server + WebSocket handler
├── agent.ts     # Claude Agent SDK session
├── prompts.ts   # System prompt for the agent
├── tools.ts     # PDF extraction + file saving
└── memory.ts    # SQLite conversation logging

evals/
├── cases.json   # Test cases
└── run-evals.ts # Evaluation runner

playground/
└── index.html   # Web UI
```

## Architecture

### Data Flow
1. PDF statistics document is extracted to plain text at startup
2. Agent reads relevant sections based on user questions
3. Markdown responses are streamed via WebSocket
4. Conversations are logged to SQLite

### Response Format

The agent formats all responses as structured markdown:

```markdown
# [Topic]

## Summary
[2-3 sentence answer]

## Key Findings
- Finding with data
- Finding with data

## Relevant Data
[Tables and statistics]

## Sources
- Page X: Section - [insight]
- Page Y: Section - [insight]
```

## Economic Topics

The agent can answer questions about:
- Economic indicators (GDP, inflation, employment)
- Interest rates and liquidity
- Minimum reserve requirements
- Financial risks and opportunities
- Sectoral analysis
- Economic trends and forecasting

## Technologies

- **Claude Agent SDK** - `@anthropic-ai/claude-agent-sdk` with WebSocket streaming
- **FastAPI-like** - Node.js http + WebSocket
- **SQLite** - `@libsql/client` for conversation logging
- **TypeScript** - Full type safety

## Development

### Edit System Prompt
Modify `src/prompts.ts` to change how the agent analyzes data.

### Add Test Cases
Add new test cases to `evals/cases.json` and run `npm run evals`.

### Customize UI
Edit `playground/index.html` to change the web interface.

## Environment Variables

- `MODEL` - Claude model to use (default: `claude-opus-4-6`)
- `PORT` - Server port (default: `3000`)

## License

Educational demonstration project.
