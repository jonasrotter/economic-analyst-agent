import 'dotenv/config';
import {
  unstable_v2_createSession,
  type SDKSession,
} from '@anthropic-ai/claude-agent-sdk';
import { SYSTEM_PROMPT } from './prompts.js';
import { loadPdf } from './tools.js';
import { writeFileSync } from 'fs';
import { join, resolve } from 'path';

export type StreamCallback = (chunk: string) => void;

const DATA_DIR = '../../data';
const TXT_PATH = join(DATA_DIR, 'statistics.txt');

export async function createAgentSession(): Promise<SDKSession> {
  const session = unstable_v2_createSession({
    model: process.env.MODEL || 'claude-opus-4-6',
    permissionMode: 'bypassPermissions',
    // Unset CLAUDECODE so the subprocess can start inside Claude Code
    env: { ...process.env, CLAUDECODE: undefined } as any,
  });

  // Sessions have no systemPrompt param — inject as first message
  const txtAbsPath = resolve(TXT_PATH);
  const initMessage =
    `${SYSTEM_PROMPT}\n\n` +
    `## Data file\n\n` +
    `The statistics report has been pre-extracted to: ${txtAbsPath}\n\n` +
    `Use your Read file tool to load relevant sections when answering questions. ` +
    `Always read the table of contents first (top of file), then the sections relevant to the question.`;

  await session.send(initMessage);

  // Drain the init response
  for await (const msg of session.stream()) {
    if (msg.type === 'result') break;
  }

  console.log('Agent session ready.');
  return session;
}

export async function chatStream(
  session: SDKSession,
  message: string,
  onChunk: StreamCallback
): Promise<void> {
  await session.send(message);

  let hasStreamed = false;

  for await (const msg of session.stream()) {
    if (msg.type === 'stream_event') {
      const event = msg.event as any;
      if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
        hasStreamed = true;
        onChunk(event.delta.text);
      }
    } else if (msg.type === 'assistant' && !hasStreamed) {
      // Fallback: non-streaming assistant message
      const content = msg.message?.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if ((block as any).type === 'text') {
            onChunk((block as any).text);
          }
        }
      }
    } else if (msg.type === 'result') {
      break;
    }
  }
}

export async function loadData(): Promise<void> {
  // Extract PDF to plain text so the agent can read it via file tools
  const result = await loadPdf('statistics.pdf');
  if (result.success && result.text) {
    writeFileSync(TXT_PATH, result.text, 'utf-8');
    console.log(`PDF extracted to ${TXT_PATH} (${result.pages} pages, ${result.text.length} chars)`);
  } else {
    console.warn(`Warning: ${result.error}`);
    writeFileSync(TXT_PATH, 'Data file not available.', 'utf-8');
  }
}
