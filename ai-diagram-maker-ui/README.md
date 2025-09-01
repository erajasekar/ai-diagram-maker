# AI Diagram Maker UI

A Next.js application that uses AI to generate D2 diagrams based on natural language descriptions.

## Features

- **AI-Powered Diagram Generation**: Describe your system architecture in natural language and get professional D2 diagrams
- **Real-time Compilation**: Instant D2 code compilation with error handling and retry mechanisms
- **Interactive Canvas**: View, zoom, and export diagrams as SVG
- **Code Editor**: Edit D2 code directly with syntax highlighting and live preview
- **MCP Integration**: Connect to remote MCP servers for enhanced tool capabilities

## MCP (Model Context Protocol) Integration

The application includes built-in MCP client integration that automatically connects to MCP servers after successful D2 compilation.

### How It Works

1. **Automatic Connection**: After a D2 diagram is successfully compiled, the app automatically attempts to connect to an MCP server at `http://localhost:8080/mcp`
2. **Tool Discovery**: The app discovers and lists all available MCP tools from the server
3. **Enhanced LLM Capabilities**: Available MCP tools are automatically included in all future LLM requests, enabling enhanced diagram creation
4. **Persistent Storage**: MCP tools are cached in localStorage for persistence across sessions

### MCP Server Requirements

- **Endpoint**: `http://localhost:8080/mcp`
- **Protocol**: HTTP with streaming support
- **Authentication**: None required (basic MCP server)

### Manual Connection

You can manually connect to an MCP server using the server icon button in the chat header:
- **Connect Button**: Appears when disconnected
- **Refresh Button**: Appears when connected, allows refreshing available tools
- **Status Indicator**: Shows connection status and number of available tools

### Available MCP Tools

When connected, the app displays:
- List of available tools in the welcome message
- Tool descriptions and input schemas
- Real-time status of MCP connection
- Enhanced LLM capabilities for diagram creation

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- MCP server running at `http://localhost:8080/mcp` (optional)

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
npm run build
npm start
```

## Usage

1. **Describe Your System**: Enter a natural language description of the system you want to diagram
2. **AI Generation**: The LLM will generate D2 code based on your description
3. **Automatic Compilation**: D2 code is automatically compiled and displayed
4. **MCP Integration**: If available, MCP tools are automatically connected for enhanced capabilities
5. **Edit & Export**: Modify the code, view the diagram, and export as SVG

## Example Prompts

- "Create a microservices architecture diagram"
- "Show a database schema for an e-commerce application"
- "Design a CI/CD pipeline diagram"
- "Create a sequence diagram for user authentication"

## Architecture

- **Frontend**: Next.js 15 with React 19
- **AI Integration**: Vercel AI SDK with Anthropic Claude
- **Diagram Compilation**: D2 language support
- **MCP Client**: Model Context Protocol integration
- **Styling**: Tailwind CSS

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License