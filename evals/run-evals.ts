import 'dotenv/config';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { createAgentSession, chatStream, loadData } from '../src/agent.js';

interface TestCase {
  id: string;
  input: string;
  expectedContains: string[];
  description: string;
}

interface TestResult {
  id: string;
  passed: boolean;
  response: string;
  missing: string[];
  duration: number;
}

async function runEvals() {
  console.log('Running evaluations...\n');

  const cases: TestCase[] = JSON.parse(readFileSync('./evals/cases.json', 'utf-8'));
  const results: TestResult[] = [];

  await loadData();
  const session = await createAgentSession();

  for (const testCase of cases) {
    console.log(`Testing: ${testCase.id}`);
    const start = Date.now();

    let response = '';
    await chatStream(session, testCase.input, (chunk) => {
      response += chunk;
    });

    const duration = Date.now() - start;
    const missing = testCase.expectedContains.filter(s =>
      !response.toLowerCase().includes(s.toLowerCase())
    );

    const passed = missing.length === 0;
    console.log(`  ${passed ? '✅' : '❌'} ${testCase.description} (${duration}ms)`);

    results.push({ id: testCase.id, passed, response, missing, duration });
  }

  // Save results
  if (!existsSync('./evals/results')) {
    mkdirSync('./evals/results', { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  writeFileSync(`./evals/results/${timestamp}.json`, JSON.stringify(results, null, 2));

  const passCount = results.filter(r => r.passed).length;
  console.log(`\nResults: ${passCount}/${results.length} passed`);
}

runEvals().catch(console.error);
