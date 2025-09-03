// Direct implementation test for D2 parser
function isD2CodeComplete(d2Code) {
  let braceCount = 0;
  let inPipeBlock = false;
  let pipeBlockDelimiter = '';
  
  const lines = d2Code.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for pipe block start (|+lang format, supporting multiple pipes)
    const pipeStartMatch = line.match(/:\s*(\|+)(\w+)?\s*$/);
    if (pipeStartMatch && !inPipeBlock) {
      inPipeBlock = true;
      pipeBlockDelimiter = pipeStartMatch[1];
      continue;
    }
    
    // Check for pipe block end (matching delimiter)
    if (inPipeBlock && line.trim() === pipeBlockDelimiter) {
      inPipeBlock = false;
      pipeBlockDelimiter = '';
      continue;
    }
    
    // Skip processing if we're inside a pipe block
    if (inPipeBlock) {
      continue;
    }
    
    // Count braces outside of pipe blocks
    for (const char of line) {
      if (char === '{') {
        braceCount++;
      } else if (char === '}') {
        braceCount--;
      }
    }
  }
  
  return braceCount === 0 && !inPipeBlock;
}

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
    name: 'Braces inside pipe blocks ignored',
    input: `explanation: |js
  function test() {
    const obj = { key: "value" };
    if (obj.key) {
      console.log("works");
    }
  }
|`,
    expected: true
  },
  {
    name: 'Wrong delimiter closing',
    input: `my_code: ||ts
  declare function getSmallPet(): Fish | Bird;
|`,
    expected: false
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
} else {
  console.log('❌ Some tests failed');
}
