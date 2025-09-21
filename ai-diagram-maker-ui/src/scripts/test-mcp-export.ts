/**
 * Test script for D2 MCP PNG export functionality
 * 
 * This script tests the new hybrid PNG export strategy:
 * 1. Try client-side canvas export first (fast)
 * 2. Fall back to MCP server export if client-side fails (reliable)
 */

import { exportD2ToPng, extractBase64FromMCPResponse } from '@/lib/d2-mcp-client';
import fs from 'fs';
import path from 'path';

// Simple D2 test diagram
const testD2Code = `
# Simple Test Diagram
A -> B: Connection
B -> C: Data Flow
C -> A: Feedback

A: {
  shape: rectangle
  style.fill: lightblue
}

B: {
  shape: circle
  style.fill: lightgreen
}

C: {
  shape: diamond
  style.fill: lightyellow
}
`;

async function testMCPExport() {
  console.log('🧪 Testing D2 MCP PNG Export...\n');
  
  try {
    console.log('📝 D2 Code to test:');
    console.log(testD2Code);
    console.log('\n🔄 Starting export process...');
    
    // Test the export functionality
    const base64Data = await exportD2ToPng(testD2Code, 'test-diagram');
    
    console.log('✅ Export successful!');
    console.log('📊 Base64 data length:', base64Data.length);
    
    // Extract and save the PNG for verification
    const pngBuffer = extractBase64FromMCPResponse(base64Data);
    const outputPath = path.join(process.cwd(), 'test-mcp-export.png');
    
    fs.writeFileSync(outputPath, pngBuffer);
    
    console.log(`💾 PNG saved to: ${outputPath}`);
    console.log(`📁 File size: ${pngBuffer.length} bytes`);
    console.log('\n🎉 MCP PNG export test completed successfully!');
    
    return true;
  } catch (error) {
    console.error('❌ MCP PNG export test failed:', error);
    
    if (error instanceof Error) {
      console.error('Error details:', error.message);
      if (error.stack) {
        console.error('Stack trace:', error.stack);
      }
    }
    
    return false;
  }
}

// Run the test if this script is executed directly
if (require.main === module) {
  testMCPExport()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Unexpected error:', error);
      process.exit(1);
    });
}

export { testMCPExport };
