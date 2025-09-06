/* eslint-disable @typescript-eslint/no-require-imports */
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

async function listMCPTools() {
  let client;
  let transport;

  try {
    console.log('Connecting to MCP server at http://localhost:8080/mcp...');
    
    // Create the transport
    transport = new StreamableHTTPClientTransport(
      new URL('http://localhost:8080/mcp')
    );

    // Create the client
    client = new Client({
      name: "MCP-Test-Client",
      version: "1.0.0"
    });

    // Connect to the transport
    await client.connect(transport);
    console.log('✅ Successfully connected to MCP server!');
    
    // List tools
    const result = await client.listTools({});
    const tools = result.tools;

    console.log('\n📋 Available tools:');
    console.log('==================');
    
    if (tools && tools.length > 0) {
      tools.forEach((tool, index) => {
        console.log(`\n${index + 1}. Tool: ${tool.name}`);
        console.log(`   Description: ${tool.description}`);
        console.log(`   Input Schema:`, JSON.stringify(tool.inputSchema, null, 2));
      });
    } else {
      console.log('No tools found on the MCP server.');
    }

  } catch (error) {
    console.error('❌ Error connecting to MCP server:', error.message);
    console.error('Full error:', error);
  } finally {
    // Ensure the client and transport are closed to release resources
    if (client) {
      try {
        await client.close();
        console.log('\n🔒 MCP client connection closed.');
      } catch (closeError) {
        console.error('Error closing client:', closeError);
      }
    }
    if (transport) {
      try {
        await transport.close();
      } catch (closeError) {
        console.error('Error closing transport:', closeError);
      }
    }
  }
}

// Test calling specific tools with real examples from d2mcp
async function testMCPTools() {
  let client;
  let transport;

  try {
    console.log('\n🧪 Testing MCP tools with real examples...');
    
    transport = new StreamableHTTPClientTransport(
      new URL('http://localhost:8080/mcp')
    );

    // Create the client
    client = new Client({
      name: "MCP-Test-Client",
      version: "1.0.0"
    });

    // Connect to the transport
    await client.connect(transport);

    // Get available tools first
    const result = await client.listTools({});
    const tools = result.tools;
    
    if (tools && tools.length > 0) {
      console.log(`\n📋 Found ${tools.length} available tools`);
      
      // Test 1: Create a simple D2 diagram
      console.log('\n🔧 Test 1: Creating a simple D2 diagram...');
      try {
        const createResult = await client.callTool({
          name: 'd2_create',
          arguments: {
            id: 'test_simple_diagram',
            content: 'user -> api: request\napi -> database: query'
          }
        });
        console.log('✅ Simple diagram created successfully!');
        console.log('Result:', createResult);
      } catch (toolError) {
        console.log('⚠️  Create diagram failed:', toolError.message);
      }

      // Test 1.1: Create a simple D2 diagram
      console.log('\n🔧 Test 1.1.1: Creating a simple D2 diagram...');
      try {
        const createResult = await client.callTool({
          name: 'd2_create',
          arguments: {
            id: 'test_simple_diagram2',
            content: 'user -> api: request\napi -> database: query2'
          }
        });
        console.log('✅ Simple diagram created successfully!');
        console.log('Result:', createResult);
      } catch (toolError) {
        console.log('⚠️  Create diagram failed:', toolError.message);
      }

      // Test 1.1: Set Oracle diagram properties
      console.log('\n🔧 Test 1.1: Setting Oracle diagram properties...');
      try {
        const setResult = await client.callTool({
          name: 'd2_oracle_set',
          arguments: {
            diagram_id: 'test_simple_diagram',
            key: 'User.shape',
            value: 'person'
          }
        });
        console.log('✅ Oracle diagram properties set successfully!');
        console.log('Result:', setResult);
      } catch (toolError) {
        console.log('⚠️  Set properties failed:', toolError.message);
      }

      // Test 1.2: Serialize Oracle diagram
      console.log('\n🔧 Test 1.2: Serializing Oracle diagram...');
      try {
        const serializeResult = await client.callTool({
          name: 'd2_oracle_serialize',
          arguments: {
            diagram_id: 'test_simple_diagram2'
          }
        });
        console.log('✅ Oracle diagram serialized successfully!');
        console.log('Result:', serializeResult.content[0]?.text);
      } catch (toolError) {
        console.log('⚠️  Serialize failed:', toolError.message);
      }

      // Test 2: Export D2 to SVG
      console.log('\n🔧 Test 2: Exporting D2 to SVG...');
      try {
        const exportResult = await client.callTool({
          name: 'd2_export',
          arguments: {
            diagramId: 'test_simple_diagram',
            format: 'svg'
          }
        });
        console.log('✅ D2 exported to SVG successfully!');
        console.log('Result contains SVG:', exportResult.content && exportResult.content[0]?.text?.includes('svg'));
        console.log('Result:', exportResult.content[0]?.text);
      } catch (toolError) {
        console.log('⚠️  Export D2 failed:', toolError.message);
      }

      // Test 3: Save D2 to file
      console.log('\n🔧 Test 3: Saving D2 to file...');
      try {
        const saveResult = await client.callTool({
          name: 'd2_save',
          arguments: {
            diagramId: 'test_simple_diagram',
            format: 'svg',
            path: '/Users/raja/Documents/Raja/projects/diagram-as-code/diagram-as-code-spike/test_diagram.svg'
          }
        });
        console.log('✅ D2 saved to file successfully!');
        console.log('Result:', saveResult);
      } catch (toolError) {
        console.log('⚠️  Save D2 failed:', toolError.message);
      }

      // Test 4: Create empty diagram with Oracle API
      console.log('\n🔧 Test 4: Creating empty diagram with Oracle API...');
      try {
        const oracleCreateResult = await client.callTool({
          name: 'd2_create',
          arguments: {
            id: 'test_oracle_diagram',
            content: ''
          }
        });
        console.log('✅ Empty diagram created with Oracle API!');
        console.log('Result:', oracleCreateResult);
      } catch (toolError) {
        console.log('⚠️  Oracle create failed:', toolError.message);
      }

      // Test 5: Add shape to Oracle diagram
      console.log('\n🔧 Test 5: Adding shape to Oracle diagram...');
      try {
        const addShapeResult = await client.callTool({
          name: 'd2_oracle_create',
          arguments: {
            diagram_id: 'test_oracle_diagram',
            key: 'User'
          }
        });
        console.log('✅ Shape added to Oracle diagram!');
        console.log('Result:', addShapeResult);
      } catch (toolError) {
        console.log('⚠️  Add shape failed:', toolError.message);
      }

      // Test 6: Get Oracle diagram info
      console.log('\n🔧 Test 6: Getting Oracle diagram info...');
      try {
        const infoResult = await client.callTool({
          name: 'd2_oracle_get_info',
          arguments: {
            diagram_id: 'test_oracle_diagram',
            info_type: 'object',
            key: 'User'
          }
        });
        console.log('✅ Oracle diagram info retrieved successfully!');
        console.log('Result:', infoResult);
      } catch (toolError) {
        console.log('⚠️  Get info failed:', toolError.message);
      }

      // Test 7: Set Oracle diagram properties
      console.log('\n🔧 Test 7: Setting Oracle diagram properties...');
      try {
        const setResult = await client.callTool({
          name: 'd2_oracle_set',
          arguments: {
            diagram_id: 'test_oracle_diagram',
            key: 'User.shape',
            value: 'person'
          }
        });
        console.log('✅ Oracle diagram properties set successfully!');
        console.log('Result:', setResult);
      } catch (toolError) {
        console.log('⚠️  Set properties failed:', toolError.message);
      }

      // Test 8: Serialize Oracle diagram
      console.log('\n🔧 Test 8: Serializing Oracle diagram...');
      try {
        const serializeResult = await client.callTool({
          name: 'd2_oracle_serialize',
          arguments: {
            diagram_id: 'test_oracle_diagram'
          }
        });
        console.log('✅ Oracle diagram serialized successfully!');
        console.log('Result:', serializeResult);
      } catch (toolError) {
        console.log('⚠️  Serialize failed:', toolError.message);
      }

    } else {
      console.log('No tools available for testing.');
    }

  } catch (error) {
    console.error('❌ Error testing MCP tools:', error.message);
  } finally {
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        console.error('Error closing client:', closeError);
      }
    }
    if (transport) {
      try {
        await transport.close();
      } catch (closeError) {
        console.error('Error closing transport:', closeError);
      }
    }
  }
}

// Main execution
async function main() {
  console.log('🚀 MCP Client Example');
  console.log('=====================\n');
  
  await listMCPTools();
  await testMCPTools();
  
  console.log('\n✨ Example completed!');
}

// Run the example
main().catch(console.error);
