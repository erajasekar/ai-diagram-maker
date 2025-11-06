# Conversation Type Tracking Implementation

## Overview

Implemented automatic tracking of conversation types in the `DiagramConversation` model to categorize how diagrams are created. This enables better analytics, filtering, and understanding of user behavior.

## Conversation Types

The system now automatically detects and saves one of four conversation types:

- **`code`**: Diagram created from a code repository using CodeUploadDialog
- **`image`**: Diagram created from uploaded image files (jpg, png, gif, svg, etc.)
- **`document`**: Diagram created from uploaded document files (pdf, doc, txt, md, etc.)
- **`text`**: Default text-based conversation (manual prompts)

## Database Schema

The `DiagramConversation` table already includes the `conversationType` field:

```prisma
model DiagramConversation {
  // ... other fields ...
  conversationType String?  @default("text") // 'text', 'image', 'document', 'code'
  // ... other fields ...
  
  @@index([conversationType, createdAt])
}
```

## Implementation Details

### 1. Conversation Type Detector Utility

**File:** `src/lib/conversation-type-detector.ts`

A new utility module that intelligently detects conversation type based on:
- Presence of code2prompt metadata (indicates code repository upload)
- File attachments in user messages (analyzes mediaType and filename)

```typescript
export function detectConversationType(
  hasCode2PromptMetadata: boolean,
  userMessages: CustomUIMessage[]
): ConversationType
```

Detection priority:
1. Code repository (code2prompt metadata) → `'code'`
2. Image files (image/* mediaType) → `'image'`
3. Document files (application/pdf, text/*, etc.) → `'document'`
4. Default → `'text'`

### 2. Database Function Updates

**File:** `src/prisma/diagramFunctions.ts`

Updated `CreateDiagramConversationData` interface and `createDiagramConversation` function:

```typescript
export interface CreateDiagramConversationData {
  // ... existing fields ...
  conversationType?: string // 'text', 'image', 'document', 'code'
  // ... other fields ...
}
```

The `createDiagramConversation` function now accepts and stores the `conversationType`:

```typescript
const conversation = await tx.diagramConversation.create({
  data: {
    // ... other fields ...
    conversationType: data.conversationType || 'text',
    // ... other fields ...
  }
})
```

### 3. Server Actions Updates

**File:** `src/app/actions/diagram-actions.ts`

Updated two key server actions to accept and pass `conversationType`:

#### `saveDiagramAndRevisionAndConversationAction`
- Accepts `conversationType` in input
- Passes it to `createDiagramConversation`

#### `createConversationAction`
- Accepts `conversationType` in input
- Passes it to `createDiagramConversation`

### 4. Client-Side Hook Updates

**File:** `src/hooks/useD2CodeProcessor.ts`

The `saveDiagramToDatabase` function now:
1. Accepts an optional `allMessages` parameter
2. Detects conversation type using the utility function
3. Passes `conversationType` to the server action

```typescript
const conversationType = detectConversationType(
  !!code2PromptMetadata, // Has code2prompt metadata
  allMessages || [] // User messages to analyze for file attachments
);
```

**File:** `src/hooks/useChatInterface.ts`

Updated to pass all messages when saving diagrams:

```typescript
onSaveDiagram(
  d2Code, 
  message, 
  lastUserPromptRef.current, 
  D2CodeSource.TEXT_MARKDOWN_BLOCK, 
  currentWorkspaceId, 
  false,
  compilationError,
  messages // Pass all messages for conversation type detection
)
```

## Detection Logic Flow

### For Code Repository Diagrams
1. User opens CodeUploadDialog
2. Selects repository and generates prompt
3. `code2PromptMetadataRef` is populated
4. When diagram is saved, detector finds code2prompt metadata
5. Sets `conversationType = 'code'`

### For Image Upload Diagrams
1. User attaches image file via chat input
2. Message includes file part with `mediaType: 'image/*'`
3. When diagram is saved, detector scans message parts
4. Finds image mediaType
5. Sets `conversationType = 'image'`

### For Document Upload Diagrams
1. User attaches PDF or document via chat input
2. Message includes file part with `mediaType: 'application/pdf'` or similar
3. When diagram is saved, detector scans message parts
4. Finds document mediaType
5. Sets `conversationType = 'document'`

### For Text Conversations
1. User types prompt without attachments or code upload
2. No code2prompt metadata, no file attachments found
3. Default `conversationType = 'text'` is used

## Logging

The implementation includes debug logging with the "RAJA" marker for easy tracking:

```typescript
console.log('RAJA: Detected conversationType=code (code2prompt metadata present)');
console.log(`RAJA: Detected conversationType=${conversationType} from file attachments`);
console.log('RAJA: Using default conversationType=text');
```

## Benefits

1. **Analytics**: Track which diagram creation methods are most popular
2. **Filtering**: Query conversations by type for analysis
3. **User Insights**: Understand how users prefer to create diagrams
4. **Feature Planning**: Identify which features to enhance based on usage
5. **Cost Analysis**: Separate costs by conversation type

## Database Queries

### Get conversations by type
```typescript
const codeConversations = await prisma.diagramConversation.findMany({
  where: { conversationType: 'code' }
});
```

### Count conversations by type
```typescript
const counts = await prisma.diagramConversation.groupBy({
  by: ['conversationType'],
  _count: true
});
```

### Recent image-based diagrams
```typescript
const imageConversations = await prisma.diagramConversation.findMany({
  where: { conversationType: 'image' },
  orderBy: { createdAt: 'desc' },
  take: 10
});
```

## Code Quality

✅ Clean, maintainable implementation following raja-dev-rules
✅ Reuses existing code structure and patterns
✅ Comprehensive inline documentation
✅ Type-safe throughout
✅ No linter errors
✅ Backward compatible (defaults to 'text')

## Testing Recommendations

1. **Code Upload**: Test creating diagram via CodeUploadDialog → verify `conversationType='code'`
2. **Image Upload**: Test uploading PNG/JPG → verify `conversationType='image'`
3. **PDF Upload**: Test uploading PDF document → verify `conversationType='document'`
4. **Text Prompt**: Test manual text prompt → verify `conversationType='text'`
5. **Mixed**: Test conversation with multiple message types → verify first detected type is used

