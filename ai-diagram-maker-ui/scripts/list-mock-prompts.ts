#!/usr/bin/env tsx

/**
 * List all available mock prompts for testing the AI chat without incurring LLM costs.
 * Usage: npm run mock:list
 */

import { MOCK_RESPONSES } from '../src/lib/mocks/mock-responses';

const usable = MOCK_RESPONSES.filter(
  (r) => r.prompt && !r.prompt.startsWith('[')
);

console.log('\n🧪 Available Mock Prompts\n');
console.log('═'.repeat(70));
console.log('\nEnable mock mode by setting USE_MOCK_RESPONSES=true in your .env.local\n');

for (const [index, mock] of usable.entries()) {
  const number = String(index + 1).padStart(2, ' ');
  const hasD2  = mock.response.includes('```d2');
  const badge  = hasD2 ? ' [D2]' : '     ';
  console.log(`  ${number}.${badge}  ${mock.id}`);
  console.log(`        Prompt : "${mock.prompt}"`);
  console.log('');
}

console.log('═'.repeat(70));
console.log(`\n  Total: ${usable.length} mock prompts available`);
console.log('\n💡 Tip: Type the prompt (or a substring) in the chat while mock mode is on.\n');
