# AI Diagram Maker UI

A Next.js application that uses AI to generate D2 diagrams based on natural language descriptions.

## Features

- **AI-Powered Diagram Generation**: Describe your system architecture in natural language and get professional D2 diagrams
- **Real-time Compilation**: Instant D2 code compilation with error handling and retry mechanisms
- **Interactive Canvas**: View, zoom, and export diagrams as SVG
- **Code Editor**: Edit D2 code directly with syntax highlighting and live preview
- **Diagram Editing**: Edit D2 code directly with real-time compilation and preview

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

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
4. **Edit & Export**: Modify the code, view the diagram, and export as SVG

## Example Prompts

- "Create a microservices architecture diagram"
- "Show a database schema for an e-commerce application"
- "Design a CI/CD pipeline diagram"
- "Create a sequence diagram for user authentication"

## Architecture

- **Frontend**: Next.js 15 with React 19
- **AI Integration**: Vercel AI SDK with Anthropic Claude
- **Diagram Compilation**: D2 language support
- **Styling**: Tailwind CSS

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License