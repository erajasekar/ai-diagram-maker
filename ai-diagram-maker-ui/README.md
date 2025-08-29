# AI Diagram Maker

Create software engineering diagrams using AI-powered conversational interface. Built with Next.js, Vercel AI SDK, and D2 (Declarative Diagramming) language.

## Features

- **Conversational Interface**: Describe your system architecture in natural language
- **AI-Powered Generation**: Uses Claude AI to generate professional D2 diagrams
- **Real-time Compilation**: Instant SVG rendering of D2 code
- **Dual View Mode**: Switch between visual diagram and D2 source code
- **Error Handling**: Automatic error detection and correction suggestions
- **Modern UI**: Clean, responsive interface optimized for productivity

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **AI**: Vercel AI SDK with Claude 3.5 Sonnet
- **Diagrams**: D2 (Declarative Diagramming) language via Terrastruct
- **Icons**: Lucide React
- **Styling**: Tailwind CSS with custom components

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Anthropic API key (for Claude AI)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ai-diagram-maker-ui
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   
   Add your Anthropic API key to `.env.local`:
   ```env
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### Creating Your First Diagram

1. **Start a Conversation**: Click "Get Started" or navigate to `/chat`
2. **Describe Your System**: Use natural language to describe your architecture
   - Example: "Create a microservices architecture with an API gateway, user service, payment service, and PostgreSQL database"
3. **View Results**: The AI will generate D2 code and compile it to an SVG diagram
4. **Toggle Views**: Switch between the visual diagram and D2 source code
5. **Iterate**: Ask for modifications or create new diagrams

### Example Prompts

- **Microservices**: "Show me a microservices architecture for an e-commerce platform"
- **Database Schema**: "Create a database schema for a blog application with users, posts, and comments"
- **CI/CD Pipeline**: "Design a CI/CD pipeline with GitHub, Docker, and AWS deployment"
- **System Architecture**: "Draw a high-level architecture for a real-time chat application"
- **API Flow**: "Show the authentication flow for a REST API with JWT tokens"

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # AI chat endpoint
│   │   └── compile-d2/route.ts    # D2 compilation endpoint
│   ├── chat/
│   │   └── page.tsx               # Main chat interface
│   ├── globals.css                # Global styles
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Landing page
└── components/                    # Reusable components (future)
```

## API Endpoints

### POST `/api/chat`
Handles AI conversation for diagram generation.
- **Input**: Array of chat messages
- **Output**: Streamed AI response with D2 code

### POST `/api/compile-d2`
Compiles D2 code to SVG format.
- **Input**: `{ d2Code: string }`
- **Output**: `{ svg: string }` or `{ error: string }`

## D2 Language Support

This application uses D2 (Declarative Diagramming) language for creating diagrams. D2 features:

- **Simple Syntax**: Easy-to-read text-based diagram definitions
- **Rich Shapes**: Support for various shapes (rectangles, circles, cylinders, etc.)
- **Styling**: Comprehensive styling options with colors and fonts
- **Layouts**: Multiple layout engines (dagre, elk, etc.)
- **Special Diagrams**: SQL tables, UML classes, sequence diagrams

## Development

### Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `ANTHROPIC_API_KEY` | API key for Claude AI | Yes |

## Deployment

### Vercel (Recommended)

1. **Connect Repository**: Import your repository to Vercel
2. **Environment Variables**: Add `ANTHROPIC_API_KEY` in Vercel dashboard
3. **Deploy**: Vercel will automatically build and deploy

### Other Platforms

Ensure your deployment platform:
- Supports Node.js 18+
- Can handle streaming responses
- Has environment variable configuration

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [D2 Language](https://d2lang.com/) by Terrastruct
- [Vercel AI SDK](https://sdk.vercel.ai/) for AI integration
- [Claude AI](https://www.anthropic.com/) by Anthropic
- [Lucide](https://lucide.dev/) for beautiful icons

## Support

If you encounter issues or have questions:

1. Check the [GitHub Issues](https://github.com/your-username/ai-diagram-maker-ui/issues)
2. Create a new issue with detailed information
3. Join our community discussions

---

**Happy Diagramming!** 🎨✨