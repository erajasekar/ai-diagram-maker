/**
 * Script to analyze user prompts and LLM responses to identify:
 * 1. User frustrations and problems
 * 2. Bugs to fix
 * 3. Overall user sentiment
 */

import * as fs from 'fs';
import * as path from 'path';

interface UserInteraction {
  email: string;
  prompt: string;
  response: string;
}

interface AnalysisResult {
  totalInteractions: number;
  uniqueUsers: number;
  frustrationPatterns: Map<string, number>;
  bugIndicators: Map<string, number>;
  positiveIndicators: Map<string, number>;
  commonRequests: Map<string, number>;
  userSentiment: {
    positive: number;
    neutral: number;
    negative: number;
  };
  detailedIssues: Array<{
    category: string;
    description: string;
    frequency: number;
    examples: string[];
  }>;
}

// Keywords indicating frustration or problems
const frustrationKeywords = [
  'not working',
  'doesn\'t work',
  'error',
  'failed',
  'broken',
  'bug',
  'issue',
  'problem',
  'wrong',
  'incorrect',
  'can\'t',
  'cannot',
  'unable',
  'stuck',
  'confused',
  'frustrated',
  'help',
  'fix',
  'again',
  'still',
  'why',
];

// Keywords indicating positive sentiment
const positiveKeywords = [
  'great',
  'awesome',
  'excellent',
  'perfect',
  'love',
  'amazing',
  'wonderful',
  'fantastic',
  'good',
  'nice',
  'thanks',
  'thank you',
  'helpful',
  'works',
  'working',
];

// Common diagram types to track requests
const diagramTypes = [
  'flowchart',
  'sequence',
  'architecture',
  'class diagram',
  'er diagram',
  'network',
  'database',
  'system design',
  'uml',
  'workflow',
];

function analyzePrompt(prompt: string): {
  hasFrustration: boolean;
  isPositive: boolean;
  diagramType: string | null;
  isSimpleRequest: boolean;
} {
  const lowerPrompt = prompt.toLowerCase();
  
  const hasFrustration = frustrationKeywords.some(keyword => 
    lowerPrompt.includes(keyword)
  );
  
  const isPositive = positiveKeywords.some(keyword => 
    lowerPrompt.includes(keyword)
  );
  
  const diagramType = diagramTypes.find(type => 
    lowerPrompt.includes(type)
  ) || null;
  
  // Very short prompts might indicate user doesn't know what to ask
  const isSimpleRequest = prompt.trim().split(' ').length <= 5;
  
  return { hasFrustration, isPositive, diagramType, isSimpleRequest };
}

function categorizeIssue(prompt: string, response: string): string[] {
  const issues: string[] = [];
  const combined = (prompt + ' ' + response).toLowerCase();
  
  if (combined.includes('error') || combined.includes('failed')) {
    issues.push('Compilation/Rendering Error');
  }
  
  if (combined.includes('layout') || combined.includes('positioning')) {
    issues.push('Layout Issues');
  }
  
  if (combined.includes('style') || combined.includes('color') || combined.includes('format')) {
    issues.push('Styling/Formatting');
  }
  
  if (combined.includes('connection') || combined.includes('arrow') || combined.includes('link')) {
    issues.push('Connection/Arrow Issues');
  }
  
  if (combined.includes('label') || combined.includes('text')) {
    issues.push('Label/Text Issues');
  }
  
  if (combined.includes('export') || combined.includes('download') || combined.includes('save')) {
    issues.push('Export/Save Issues');
  }
  
  if (combined.includes('slow') || combined.includes('performance') || combined.includes('loading')) {
    issues.push('Performance Issues');
  }
  
  if (prompt.trim().split(' ').length <= 3 && !combined.includes('create') && !combined.includes('make')) {
    issues.push('Unclear User Intent');
  }
  
  return issues;
}

function parseCSVData(csvContent: string): UserInteraction[] {
  const interactions: UserInteraction[] = [];
  
  // Simple CSV parsing - split by lines and handle quoted fields
  const lines = csvContent.split('\n');
  
  for (let i = 1; i < lines.length; i++) { // Skip header
    const line = lines[i].trim();
    if (!line) continue;
    
    // Parse CSV with potential multi-line fields
    const fields: string[] = [];
    let currentField = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === '|' && !inQuotes) {
        fields.push(currentField.trim());
        currentField = '';
      } else {
        currentField += char;
      }
    }
    fields.push(currentField.trim());
    
    if (fields.length >= 3) {
      interactions.push({
        email: fields[0],
        prompt: fields[1],
        response: fields[2] || '',
      });
    }
  }
  
  return interactions;
}

function analyzeInteractions(interactions: UserInteraction[]): AnalysisResult {
  const result: AnalysisResult = {
    totalInteractions: interactions.length,
    uniqueUsers: new Set(interactions.map(i => i.email)).size,
    frustrationPatterns: new Map(),
    bugIndicators: new Map(),
    positiveIndicators: new Map(),
    commonRequests: new Map(),
    userSentiment: {
      positive: 0,
      neutral: 0,
      negative: 0,
    },
    detailedIssues: [],
  };
  
  const issueExamples = new Map<string, string[]>();
  
  interactions.forEach(interaction => {
    const analysis = analyzePrompt(interaction.prompt);
    
    // Sentiment analysis
    if (analysis.hasFrustration) {
      result.userSentiment.negative++;
    } else if (analysis.isPositive) {
      result.userSentiment.positive++;
    } else {
      result.userSentiment.neutral++;
    }
    
    // Track diagram types
    if (analysis.diagramType) {
      result.commonRequests.set(
        analysis.diagramType,
        (result.commonRequests.get(analysis.diagramType) || 0) + 1
      );
    }
    
    // Track simple requests (might indicate UX issues)
    if (analysis.isSimpleRequest) {
      result.commonRequests.set(
        'Very short prompts',
        (result.commonRequests.get('Very short prompts') || 0) + 1
      );
    }
    
    // Categorize issues
    const issues = categorizeIssue(interaction.prompt, interaction.response);
    issues.forEach(issue => {
      result.bugIndicators.set(issue, (result.bugIndicators.get(issue) || 0) + 1);
      
      if (!issueExamples.has(issue)) {
        issueExamples.set(issue, []);
      }
      const examples = issueExamples.get(issue)!;
      if (examples.length < 3) {
        examples.push(interaction.prompt.substring(0, 100));
      }
    });
    
    // Track frustration keywords
    frustrationKeywords.forEach(keyword => {
      if (interaction.prompt.toLowerCase().includes(keyword)) {
        result.frustrationPatterns.set(
          keyword,
          (result.frustrationPatterns.get(keyword) || 0) + 1
        );
      }
    });
    
    // Track positive indicators
    positiveKeywords.forEach(keyword => {
      if (interaction.prompt.toLowerCase().includes(keyword)) {
        result.positiveIndicators.set(
          keyword,
          (result.positiveIndicators.get(keyword) || 0) + 1
        );
      }
    });
  });
  
  // Build detailed issues array
  result.bugIndicators.forEach((frequency, category) => {
    result.detailedIssues.push({
      category,
      description: `Users experiencing ${category.toLowerCase()}`,
      frequency,
      examples: issueExamples.get(category) || [],
    });
  });
  
  // Sort by frequency
  result.detailedIssues.sort((a, b) => b.frequency - a.frequency);
  
  return result;
}

function generateReport(result: AnalysisResult): string {
  let report = '# AI Diagram Maker - User Feedback Analysis\n\n';
  
  report += '## Executive Summary\n\n';
  report += `- **Total Interactions Analyzed**: ${result.totalInteractions}\n`;
  report += `- **Unique Users**: ${result.uniqueUsers}\n`;
  report += `- **Average Interactions per User**: ${(result.totalInteractions / result.uniqueUsers).toFixed(1)}\n\n`;
  
  report += '## Overall User Sentiment\n\n';
  const totalSentiment = result.userSentiment.positive + result.userSentiment.neutral + result.userSentiment.negative;
  const positivePercent = ((result.userSentiment.positive / totalSentiment) * 100).toFixed(1);
  const neutralPercent = ((result.userSentiment.neutral / totalSentiment) * 100).toFixed(1);
  const negativePercent = ((result.userSentiment.negative / totalSentiment) * 100).toFixed(1);
  
  report += `- **Positive**: ${result.userSentiment.positive} (${positivePercent}%)\n`;
  report += `- **Neutral**: ${result.userSentiment.neutral} (${neutralPercent}%)\n`;
  report += `- **Negative/Frustrated**: ${result.userSentiment.negative} (${negativePercent}%)\n\n`;
  
  if (result.userSentiment.positive > result.userSentiment.negative) {
    report += '✅ **Overall sentiment is POSITIVE** - Users are generally satisfied with the product.\n\n';
  } else if (result.userSentiment.negative > result.userSentiment.positive * 1.5) {
    report += '⚠️ **Overall sentiment is NEGATIVE** - Significant user frustration detected.\n\n';
  } else {
    report += '➡️ **Overall sentiment is MIXED** - Room for improvement.\n\n';
  }
  
  report += '## Top Issues to Address (Priority Order)\n\n';
  result.detailedIssues.slice(0, 10).forEach((issue, index) => {
    report += `### ${index + 1}. ${issue.category}\n`;
    report += `- **Frequency**: ${issue.frequency} occurrences\n`;
    report += `- **Impact**: ${((issue.frequency / result.totalInteractions) * 100).toFixed(1)}% of interactions\n`;
    if (issue.examples.length > 0) {
      report += `- **Example prompts**:\n`;
      issue.examples.forEach(ex => {
        report += `  - "${ex}..."\n`;
      });
    }
    report += '\n';
  });
  
  report += '## Most Common Frustration Keywords\n\n';
  const sortedFrustrations = Array.from(result.frustrationPatterns.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  sortedFrustrations.forEach(([keyword, count]) => {
    report += `- **"${keyword}"**: ${count} times\n`;
  });
  report += '\n';
  
  report += '## Positive Feedback Indicators\n\n';
  const sortedPositive = Array.from(result.positiveIndicators.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  if (sortedPositive.length > 0) {
    sortedPositive.forEach(([keyword, count]) => {
      report += `- **"${keyword}"**: ${count} times\n`;
    });
  } else {
    report += '⚠️ No significant positive feedback detected in prompts.\n';
  }
  report += '\n';
  
  report += '## Most Requested Diagram Types\n\n';
  const sortedRequests = Array.from(result.commonRequests.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  
  sortedRequests.forEach(([type, count]) => {
    report += `- **${type}**: ${count} requests\n`;
  });
  report += '\n';
  
  report += '## Recommendations\n\n';
  report += '### Should You Continue Building This Product?\n\n';
  
  if (positivePercent > '40' && result.uniqueUsers > 10) {
    report += '✅ **YES** - There is clear user engagement and positive sentiment. Focus on:\n';
    report += '1. Fixing the top 3-5 issues identified above\n';
    report += '2. Improving UX for common use cases\n';
    report += '3. Adding better onboarding/examples\n';
  } else if (negativePercent > '50') {
    report += '⚠️ **PIVOT NEEDED** - High frustration levels suggest fundamental issues:\n';
    report += '1. Address critical bugs before adding features\n';
    report += '2. Consider user research/interviews\n';
    report += '3. Simplify the core experience\n';
  } else {
    report += '➡️ **CAUTIOUSLY CONTINUE** - Mixed signals suggest:\n';
    report += '1. Product has potential but needs refinement\n';
    report += '2. Focus on reducing friction points\n';
    report += '3. Gather more qualitative feedback\n';
  }
  report += '\n';
  
  report += '### Immediate Action Items\n\n';
  report += '1. **Fix top 3 bug categories** identified in this report\n';
  report += '2. **Improve error messages** - Make them actionable\n';
  report += '3. **Add examples/templates** - Help users get started\n';
  report += '4. **Better onboarding** - Guide users on what to ask\n';
  report += '5. **Performance optimization** - If loading/slow issues detected\n';
  
  return report;
}

// Main execution
async function main() {
  console.log('Starting user feedback analysis...\n');
  
  // You would load your CSV file here
  // For now, this is a template that can be run with actual data
  
  console.log('This script is ready to analyze your CSV data.');
  console.log('Please provide the CSV file path as an argument.\n');
  console.log('Usage: npm run analyze-feedback <path-to-csv>');
}

main().catch(console.error);

export { analyzeInteractions, parseCSVData, generateReport };
