#!/usr/bin/env tsx

/**
 * Configuration Validation Script
 * 
 * This script validates your environment configuration and provides
 * helpful feedback about missing or invalid environment variables.
 * 
 * Usage: npm run validate-config
 */

import { validateConfig, config } from '../src/lib/config';

function main() {
  console.log('🔍 Validating application configuration...\n');

  const validation = validateConfig();

  if (validation.isValid) {
    console.log('✅ Configuration validation passed!\n');
    
    // Display current configuration (without sensitive values)
    console.log('📋 Current Configuration:');
    console.log('─'.repeat(50));
    
    try {
      const cfg = config;
      
      console.log(`Environment: ${cfg.env.nodeEnv}`);
      console.log(`AI Provider: ${cfg.ai.provider}`);
      console.log(`AI Model: ${cfg.ai.provider === 'openai' ? cfg.ai.openai.model : cfg.ai.anthropic.model}`);
      console.log(`Mock Responses: ${cfg.features.mockResponses ? 'Enabled' : 'Disabled'}`);
      console.log(`Supabase URL: ${cfg.supabase.url ? '✓ Set' : '✗ Missing'}`);
      console.log(`Supabase Key: ${cfg.supabase.anonKey ? '✓ Set' : '✗ Missing'}`);
      console.log(`D2 Layout (Client): ${cfg.d2.client.layout}`);
      console.log(`D2 Theme (Client): ${cfg.d2.client.theme}`);
      console.log(`D2 Layout (Server): ${cfg.d2.server.layout}`);
      console.log(`D2 Theme (Server): ${cfg.d2.server.theme}`);
      console.log(`Max LLM Retry: ${cfg.app.maxLlmD2CodeRetry}`);
      
      if (cfg.ai.provider === 'anthropic') {
        console.log(`Anthropic API Key: ${cfg.ai.anthropic.apiKey ? '✓ Set' : '✗ Missing'}`);
      } else {
        console.log(`OpenAI API Key: ${cfg.ai.openai.apiKey ? '✓ Set' : '✗ Missing'}`);
      }
      
    } catch (error) {
      console.log('❌ Error displaying configuration:', error);
    }
    
  } else {
    console.log('❌ Configuration validation failed!\n');
    console.log('Errors found:');
    validation.errors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
    
    console.log('\n💡 Tips:');
    console.log('• Check your .env.local file exists and has the required variables');
    console.log('• Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set');
    console.log('• Set ANTHROPIC_API_KEY if using Anthropic (default)');
    console.log('• Set OPENAI_API_KEY if using OpenAI');
    console.log('• Set AI_PROVIDER=openai if you want to use OpenAI instead of Anthropic');
    
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
