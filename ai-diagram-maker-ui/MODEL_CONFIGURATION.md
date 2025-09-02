# AI Model Configuration

This application supports configurable AI models through environment variables. You can switch between Anthropic's Claude models and OpenAI's GPT models.

## Environment Variables

Create a `.env.local` file in your project root with the following variables:

```env
# AI Model Configuration
# Choose between "anthropic" or "openai"
AI_PROVIDER=anthropic

# Model names for each provider
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
OPENAI_MODEL=gpt-4o-mini

# API Keys (only set the one for your chosen provider)
ANTHROPIC_API_KEY=your_anthropic_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
```

## Configuration Options

### AI Provider
- `anthropic`: Use Anthropic's Claude models (default)
- `openai`: Use OpenAI's GPT models

### Model Names

#### Anthropic Models
- `claude-3-5-sonnet-20241022` (default)
- `claude-3-5-haiku-20241022`
- `claude-3-opus-20240229`

#### OpenAI Models
- `gpt-4o-mini` (default)
- `gpt-4o`
- `gpt-4-turbo`
- `gpt-3.5-turbo`

## Usage Examples

### Using Anthropic Claude (Default)
```env
AI_PROVIDER=anthropic
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
ANTHROPIC_API_KEY=sk-ant-api03-...
```

### Using OpenAI GPT-4o Mini
```env
AI_PROVIDER=openai
OPENAI_MODEL=gpt-4o-mini
OPENAI_API_KEY=sk-...
```

### Using OpenAI GPT-4o
```env
AI_PROVIDER=openai
OPENAI_MODEL=gpt-4o
OPENAI_API_KEY=sk-...
```

## API Key Security

- Never commit your API keys to version control
- Use `.env.local` for local development (this file is gitignored)
- For production, set environment variables in your deployment platform
- Keep your API keys secure and rotate them regularly

## Error Handling

The application will throw an error if:
- The required API key is missing for the selected provider
- An invalid provider is specified
- The model name is not supported

## Cost Considerations

- **GPT-4o Mini**: Most cost-effective option at $0.15/1M input tokens, $0.60/1M output tokens
- **GPT-4o**: Higher cost but more capable
- **Claude 3.5 Sonnet**: Competitive pricing with excellent performance
- **Claude 3.5 Haiku**: Fastest and most cost-effective Claude option

Choose the model that best fits your use case and budget requirements.
