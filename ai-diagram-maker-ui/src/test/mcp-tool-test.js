/* eslint-disable @typescript-eslint/no-require-imports */
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

async function testMCPTool() {
  let client;
  let transport;

  // Generate unique diagram ID with timestamp
  const diagramId = `test_x_to_y_diagram_${Date.now()}`;

  try {
    console.log('🚀 MCP Tool Test');
    console.log('================\n');
    console.log(`📋 Using diagram ID: ${diagramId}\n`);
    
    console.log('Connecting to MCP server at http://localhost:8080/mcp...');
    
    // Create the transport
    transport = new StreamableHTTPClientTransport(
      new URL('http://localhost:8080/mcp')
    );

    // Create the client
    client = new Client({
      name: "MCP-Tool-Test-Client",
      version: "1.0.0"
    });

    // Connect to the transport
    await client.connect(transport);
    console.log('✅ Successfully connected to MCP server!');
    
    // Step 1: Create a diagram "x -> y -> z"
    console.log('\n🔧 Step 1: Creating diagram "x -> y -> z"...');
    try {
      const createResult = await client.callTool({
        name: 'd2_create',
        arguments: {
          id: diagramId,
          content: 'x -> y -> z'
        }
      });
      console.log('✅ Diagram created successfully!');
      console.log('Result:', createResult);
    } catch (toolError) {
      console.log('❌ Create diagram failed:', toolError.message);
      throw toolError;
    }

    // Step 2: Delete element y from the diagram
    console.log('\n🔧 Step 2: Deleting element y from the diagram...');
    try {
      const deleteResult = await client.callTool({
        name: 'd2_oracle_delete',
        arguments: {
          diagram_id: diagramId,
          key: 'y'
        }
      });
      console.log('✅ Element y deleted successfully!');
      console.log('Result:', deleteResult);
    } catch (toolError) {
      console.log('❌ Delete element failed:', toolError.message);
      throw toolError;
    }

    // Step 3: Serialize the diagram to see the result after deletion
    console.log('\n🔧 Step 3: Serializing diagram to see the result after deletion...');
    try {
      const serializeResult = await client.callTool({
        name: 'd2_oracle_serialize',
        arguments: {
          diagram_id: diagramId
        }
      });
      console.log('✅ Diagram serialized successfully!');
      console.log('Final diagram content after deleting y:');
      console.log(serializeResult.content[0]?.text || 'No content found');
    } catch (toolError) {
      console.log('❌ Serialize failed:', toolError.message);
      throw toolError;
    }

    console.log('\n✨ Test completed successfully!');
    console.log('The diagram "x -> y -> z" was created and element y was deleted, leaving x -> z.');

  } catch (error) {
    console.error('❌ Error in MCP tool test:', error.message);
    console.error('Full error:', error);
    process.exit(1);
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

// Run the test
testMCPTool().catch(console.error);
