# Chat Interface Formatting Fix

## Issue
The chat interface was displaying formatting issues in LLM responses:
1. **Extra underscores** appearing at the end of paragraphs and list items (e.g., "same._", "were_")
2. Text appeared messy and unprofessional

### Example of Issue
```
I'll update the Client_App participant name...exactly the same._

The changes I made:
- Changed the participant identifier...were_
```

## Root Cause
The issue was caused by **Streamdown v1.1.6**'s `parseIncompleteMarkdown={true}` feature. When parsing streaming markdown content, Streamdown was leaving underscore (`_`) artifacts in the rendered HTML. These underscores are markdown emphasis markers that weren't being properly handled during incomplete markdown parsing.

## Solution
Added a post-processing function `cleanMarkdownArtifacts()` that removes these trailing underscore artifacts before rendering.

### Changes Made

#### 1. Added Cleanup Function (`src/lib/diagram-utils.ts`)
```typescript
/**
 * Clean markdown artifacts (like trailing underscores) that may appear from Streamdown's incomplete parsing
 */
export const cleanMarkdownArtifacts = (text: string): string => {
  if (!text) return text;
  
  // Remove trailing underscores that appear at the end of lines/paragraphs
  // This is a known issue with Streamdown's parseIncompleteMarkdown feature
  // Pattern: underscore followed by optional whitespace at end of line or before newline
  let cleanedText = text.replace(/_(\s*?)(\n|$)/g, '$1$2');
  
  // Also handle cases where underscore appears at the very end
  cleanedText = cleanedText.replace(/_$/g, '');
  
  return cleanedText;
};
```

#### 2. Updated Chat Interface (`src/components/chat/ChatInterface.tsx`)
- Imported the new `cleanMarkdownArtifacts` function
- Added it to the text processing pipeline before passing to Streamdown:

```typescript
<Streamdown parseIncompleteMarkdown={true}>
  {cleanMarkdownArtifacts(getTextWithoutD2Code(extractTextFromMessageParts(message.parts)))}
</Streamdown>
```

## Result
- ✅ No more trailing underscores in rendered text
- ✅ Bullet points display correctly with proper Tailwind styling
- ✅ Clean, professional-looking chat interface
- ✅ Maintains streaming functionality without artifacts

## Technical Details
- The function uses regex to identify and remove trailing underscores at line endings
- Pattern 1: `/_(\s*?)(\n|$)/g` - Removes underscore before newlines or end of string
- Pattern 2: `/_$/g` - Catches any remaining trailing underscores at the very end
- Works seamlessly with existing D2 code filtering and message processing

## Files Modified
1. `/src/lib/diagram-utils.ts` - Added `cleanMarkdownArtifacts()` function
2. `/src/components/chat/ChatInterface.tsx` - Integrated cleanup into render pipeline

