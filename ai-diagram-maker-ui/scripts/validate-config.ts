#!/usr/bin/env tsx

/**
 * Configuration Validation Script
 * 
 * This script validates your environment configuration and provides
 * helpful feedback about missing or invalid environment variables.
 * 
 * Usage: npm run validate-config
 */

import { validateConfig, getRawConfig } from '../src/lib/config';

function main() {
  console.log('🔍 Validating application configuration...\n');

  const validation = validateConfig();

  if (validation.isValid) {
    console.log('✅ Configuration validation passed!\n');
    
    // Display current configuration (without sensitive values)
    console.log('📋 Current Configuration:');
    console.log('─'.repeat(50));
    
    try {
      // Get raw config without triggering validation
      const rawConfig = getRawConfig();
      
      console.log(`Environment: ${rawConfig.NODE_ENV}`);
      console.log(`AI Provider: ${rawConfig.AI_PROVIDER}`);
      console.log(`AI Model: ${rawConfig.AI_PROVIDER === 'openai' ? rawConfig.OPENAI_MODEL : rawConfig.ANTHROPIC_MODEL}`);
      console.log(`Mock Responses: ${rawConfig.ENABLE_MOCK_RESPONSES ? 'Enabled' : 'Disabled'}`);
      console.log(`Supabase URL: ${rawConfig.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Missing'}`);
      console.log(`Supabase Key: ${rawConfig.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Missing'}`);
      console.log(`D2 Layout (Client): ${rawConfig.NEXT_PUBLIC_D2_LAYOUT}`);
      console.log(`D2 Theme (Client): ${rawConfig.NEXT_PUBLIC_D2_THEME}`);
      console.log(`D2 Layout (Server): ${rawConfig.D2_LAYOUT}`);
      console.log(`D2 Theme (Server): ${rawConfig.D2_THEME}`);
      console.log(`Max LLM Retry: ${rawConfig.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY}`);
      
      if (rawConfig.AI_PROVIDER === 'anthropic') {
        console.log(`Anthropic API Key: ${rawConfig.ANTHROPIC_API_KEY ? '✓ Set' : '✗ Missing'}`);
      } else {
        console.log(`OpenAI API Key: ${rawConfig.OPENAI_API_KEY ? '✓ Set' : '✗ Missing'}`);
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
