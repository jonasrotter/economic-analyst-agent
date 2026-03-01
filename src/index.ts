import 'dotenv/config';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import open from 'open';
import { createAgentSession, chatStream, loadData } from './agent.js';
import { saveHtmlReport } from './tools.js';
import { initMemory, logConversation } from './memory.js';

const port = Number(process.env.PORT) || 3000;

let session: any = null;
let lastResponse = '';
let lastQuestion = '';

// HTTP server for playground
const server = createServer((req, res) => {
  if (req.url === '/' || req.url === '/playground') {
    const html = readFileSync('./playground/index.html', 'utf-8');
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
  } else if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

// WebSocket server for streaming chat
const wss = new WebSocketServer({ server });

wss.on('connection', async (ws: WebSocket) => {
  console.log('[WS] Client connected');

  ws.on('message', async (message: Buffer) => {
    const msg = message.toString();
    console.log(`[Chat] ${msg.substring(0, 60)}...`);

    // Reset session command
    if (msg === '__RESET_SESSION__') {
      console.log('[Reset] Creating new session...');
      if (session?.close) session.close();
      session = await createAgentSession();
      ws.send(JSON.stringify({ type: 'reset', message: 'Session reset. Ready for new conversation.' }));
      return;
    }

    // Save report command
    if (msg === '__SAVE_REPORT__') {
      if (!lastResponse) {
        ws.send(JSON.stringify({ type: 'error', message: 'No conversation to save. Ask a question first.' }));
        return;
      }

      const filename = generateFilename(lastQuestion);
      const markdown = `# Economic Analysis Report\n\n**Question:** ${lastQuestion}\n\n${lastResponse}`;
      const result = saveHtmlReport(filename.replace('.html', '.md'), markdown);
      if (result.success) {
        ws.send(JSON.stringify({ type: 'saved', path: result.path }));
      } else {
        ws.send(JSON.stringify({ type: 'error', message: result.error }));
      }
      return;
    }

    lastQuestion = msg;
    lastResponse = '';

    try {
      await chatStream(session, msg, (chunk) => {
        lastResponse += chunk;
        ws.send(JSON.stringify({ type: 'delta', content: chunk }));
      });

      ws.send(JSON.stringify({ type: 'done' }));
      await logConversation(msg, lastResponse);
      console.log(`[Done] ${lastResponse.length} chars`);

    } catch (err: any) {
      console.error('[Error]', err.message);
      ws.send(JSON.stringify({ type: 'error', message: err.message }));
    }
  });

  ws.on('close', () => {
    console.log('[WS] Client disconnected');
  });
});

function generateFilename(question: string): string {
  const slug = question.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 50);
  return `${slug}-report.md`;
}

// Startup
async function main() {
  console.log('Economic Analyst Agent - Starting...');
  await initMemory();

  // Extract PDF to text so the agent can read it via file tools
  await loadData();

  // Create session ONCE at startup for multi-turn conversation
  session = await createAgentSession();
  console.log('Session created. Ready for conversation.');

  server.listen(port, async () => {
    const url = `http://localhost:${port}`;
    console.log(`Server: ${url}`);
    await open(url);
  });
}

main().catch(console.error);
