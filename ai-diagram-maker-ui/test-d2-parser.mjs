// Simple test runner for D2 parser using ES modules
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read and evaluate the D2 parser code
const d2ParserCode = readFileSync(join(__dirname, 'src/lib/d2-parser.ts'), 'utf8');

// Simple TypeScript to JavaScript conversion for the parser
const jsCode = d2ParserCode
  .replace(/export interface.*?\}/gs, '') // Remove interface
  .replace(/export function/g, 'function')
  .replace(/: string/g, '')
  .replace(/: boolean/g, '')
  .replace(/: number/g, '')
  .replace(/: D2ParseResult/g, '');

// Evaluate the code
eval(jsCode);

// Test cases
const tests = [
  {
    name: 'Simple complete D2 code',
    input: 'direction: right\nx -> y',
    expected: true
  },
  {
    name: 'Incomplete single block',
    input: `x: Node X {
  shape: rectangle`,
    expected: false
  },
  {
    name: 'Complete single block',
    input: `x: Node X {
  shape: rectangle
  style.fill: "#E3F2FD"
}`,
    expected: true
  },
  {
    name: 'Complete nested blocks',
    input: `x: Node X {
  shape: rectangle
  z: {
    a -> b
  }
}`,
    expected: true
  },
  {
    name: 'Incomplete pipe block',
    input: `explanation: |md
  # I can do headers
  - lists`,
    expected: false
  },
  {
    name: 'Complete pipe block',
    input: `explanation: |md
  # I can do headers
  - lists
|`,
    expected: true
  },
  {
    name: 'Double pipe block',
    input: `my_code: ||ts
  declare function getSmallPet(): Fish | Bird;
||`,
    expected: true
  },
  {
    name: 'Triple pipe block',
    input: `my_code: |||ts
  declare function getSmallPet(): Fish | Bird;
  const works = (a > 1) || (b < 2)
|||`,
    expected: true
  },
  {
    name: 'Incomplete triple pipe',
    input: `my_code: |||ts
  declare function getSmallPet(): Fish | Bird;
  const works = (a > 1) || (b < 2)`,
    expected: false
  },
  {
    name: 'Mixed braces and pipes',
    input: `x: Node X {
  shape: rectangle
  explanation: |md
    # This is a header
  |
  style.fill: "#E3F2FD"
}`,
    expected: true
  },
  {
    name: 'Braces inside pipe blocks should be ignored',
    input: `explanation: |js
  function test() {
    const obj = { key: "value" };
    if (obj.key) {
      console.log("works");
    }
  }
|`,
    expected: true
  }
];

// Run tests
console.log('🧪 Running D2 Parser Tests\n');

let passed = 0;
let failed = 0;

tests.forEach((test, index) => {
  try {
    const result = isD2CodeComplete(test.input);
    if (result === test.expected) {
      console.log(`✅ Test ${index + 1}: ${test.name}`);
      passed++;
    } else {
      console.log(`❌ Test ${index + 1}: ${test.name}`);
      console.log(`   Expected: ${test.expected}, Got: ${result}`);
      failed++;
    }
  } catch (error) {
    console.log(`💥 Test ${index + 1}: ${test.name} - ERROR: ${error.message}`);
    failed++;
  }
});

console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('🎉 All tests passed!');
  process.exit(0);
} else {
  console.log('❌ Some tests failed');
  process.exit(1);
}
