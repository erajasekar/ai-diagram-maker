# Code Upload Button Visibility Control

## Overview
Implemented conditional enabling/disabling for the code upload button in the chat interface. The button is now only enabled when creating a new diagram (before any diagram has been created), and disabled when editing existing diagrams.

## User Experience
- **New Diagram** (no diagram created yet): Code upload button (Code2 icon) is **enabled**, allowing users to generate diagrams from GitHub repositories
- **Editing Existing Diagram**: Code upload button is **disabled** with tooltip "Code upload is only available when creating a new diagram"
- **Button Always Visible**: The button remains visible but disabled, providing clear feedback to users about the feature's availability

## Implementation Details

### 1. ModernChatInput Component
**File**: `/src/components/chat/ModernChatInput.tsx`

**Changes**:
- Added `showCodeUpload?: boolean` prop to `ModernChatInputProps` interface
- Defaults to `true` for backward compatibility
- Button is always rendered but disabled when `showCodeUpload` is `false`
- Conditional tooltip shows helpful message when disabled

```typescript
interface ModernChatInputProps {
  // ... other props
  showCodeUpload?: boolean; // Enable code upload button only for new diagrams
}

export const ModernChatInput = ({
  // ... other props
  showCodeUpload = true // Default to true (enabled) for backward compatibility
}: ModernChatInputProps) => {
  // ...
  <Button
    type="button"
    variant="ghost"
    size="sm"
    onClick={onTriggerCodeUpload}
    disabled={!hasCredits || !showCodeUpload}
    title={!showCodeUpload ? "Code upload is only available when creating a new diagram" : "Generate diagram from code repository"}
  >
    <Code2 className="w-4 h-4" />
  </Button>
}
```

### 2. ChatInterface Component
**File**: `/src/components/chat/ChatInterface.tsx`

**Changes**:
- Added `showCodeUpload?: boolean` prop to `ChatInterfaceProps` interface
- Defaults to `true` for backward compatibility
- Passes the prop through to `ModernChatInput`

```typescript
interface ChatInterfaceProps {
  // ... other props
  showCodeUpload?: boolean; // Enable code upload button only for new diagrams
}

export const ChatInterface = ({
  // ... other props
  showCodeUpload = true,
}: ChatInterfaceProps) => {
  return (
    // ...
    <ModernChatInput
      // ... other props
      showCodeUpload={showCodeUpload}
    />
  );
};
```

### 3. DiagramChatPage Component
**File**: `/src/components/DiagramChatPage.tsx`

**Changes**:
- Passes `showCodeUpload={!d2Processor.currentDiagramId}` to `ChatInterface`
- Checks if a diagram has been created (has an ID) rather than just checking the URL
- `showCodeUpload` is `true` when no diagram ID exists yet (truly new diagram)
- `showCodeUpload` is `false` once a diagram has been created, even if URL is still `/diagram/new`

```typescript
<ChatInterface
  // ... other props
  showCodeUpload={!d2Processor.currentDiagramId}
  // ... other props
/>
```

**Why check `currentDiagramId` instead of URL?**
- When user creates a diagram from `/diagram/new`, the URL stays the same but `currentDiagramId` gets set
- This prevents users from uploading code again after they've already started working on a diagram
- Handles both cases: opening existing diagram AND creating new diagram that hasn't been saved yet

## Behavior

### Scenario 1: Brand New Diagram (No ID Yet)
- URL: `/diagram/new`
- `currentDiagramId = ""` (empty)
- `showCodeUpload = true`
- Code upload button is **enabled**
- Tooltip: "Generate diagram from code repository"
- Users can generate diagrams from GitHub repositories

### Scenario 2: Working on New Diagram (After First Save)
- URL: `/diagram/new` (stays the same)
- `currentDiagramId = "abc123"` (has value)
- `showCodeUpload = false`
- Code upload button is **disabled**
- Tooltip: "Code upload is only available when creating a new diagram"
- Users can only modify diagrams through chat or code editor

### Scenario 3: Editing Existing Diagram
- URL: `/diagram/[id]`
- `currentDiagramId = "[id]"` (has value)
- `showCodeUpload = false`
- Code upload button is **disabled**
- Tooltip: "Code upload is only available when creating a new diagram"
- Users can only modify diagrams through chat or code editor

## Benefits

1. **Clearer UX**: Users understand that code-to-diagram is for initial creation only
2. **Visual Feedback**: Button remains visible but disabled with helpful tooltip
3. **Prevents Confusion**: Tooltip explains why the feature is unavailable
4. **Maintains Simplicity**: Keeps the editing interface focused on diagram modification
5. **Backward Compatible**: Default values ensure existing code continues to work
6. **Handles All Cases**: Works correctly whether URL changes or stays at `/diagram/new`

## Testing

✅ TypeScript compilation passes with no errors
✅ Prop chain properly flows from DiagramChatPage → ChatInterface → ModernChatInput
✅ Default values ensure backward compatibility
✅ Button is disabled (not hidden) with contextual tooltip
✅ Checks `currentDiagramId` instead of URL to handle all scenarios
✅ File attachment button remains unaffected

## Related Features

- Code upload dialog: `/src/components/chat/CodeUploadDialog.tsx`
- Code2Prompt integration: `/src/app/actions/code2prompt-actions.ts`
- GitHub file selection: `/src/lib/github-utils.ts`
