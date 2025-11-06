# Code to Diagram Feature Implementation

## Overview
Successfully implemented a comprehensive feature for generating diagrams from source code repositories. Users can now upload code from public GitHub repositories and automatically generate diagram prompts using the Code2Prompt API.

## Key Components

### 1. CodeUploadDialog Component
**Location**: `/src/components/chat/CodeUploadDialog.tsx`

A multi-step wizard dialog that guides users through the code upload process:

#### Step 1: Repository Type Selection
- **Public Repository**: Fully functional - allows access to any public GitHub repository
- **Private Repository**: Disabled with "Coming Soon" badge - will be implemented in future phase

#### Step 2: Repository URL Input
- User enters the full GitHub repository URL
- Validation ensures URL is provided before proceeding
- Example format: `https://github.com/username/repository`

#### Step 3: Directory Selection (Placeholder)
- Currently shows a placeholder message indicating this feature is coming soon
- For now, all files in the repository will be analyzed
- Future implementation will include interactive directory tree browser

#### Step 4: Diagram Configuration
- **Diagram Type Selection**: 4 options available
  - Flowchart: Process flows and decision trees
  - Sequence Diagram: Interactions between components
  - ERD: Database schema and relationships
  - UML Class Diagram: Class structures and relationships
- **Custom Instructions**: Optional textarea for additional context
- **Generate Button**: Triggers the prompt generation process

### 2. ModernChatInput Enhancement
**Location**: `/src/components/chat/ModernChatInput.tsx`

Added a new Code icon button next to the existing attachment button:
- Icon: `Code2` from lucide-react
- Tooltip: "Generate diagram from code repository"
- Disabled when user has no credits
- Triggers the CodeUploadDialog when clicked

### 3. ChatInterface Update
**Location**: `/src/components/chat/ChatInterface.tsx`

Added new prop `onTriggerCodeUpload` to support the code upload functionality:
- Passes the callback through to ModernChatInput
- Maintains existing file attachment functionality

### 4. DiagramChatPage Integration
**Location**: `/src/components/DiagramChatPage.tsx`

Integrated the complete code upload flow:

**State Management**:
- `showCodeUploadDialog`: Controls dialog visibility

**Handler Functions**:
- `handleTriggerCodeUpload()`: Opens the code upload dialog
- `handleGeneratePrompt()`: Processes the code upload data
  - Calls `generatePromptFromCode` server action
  - Sets the generated prompt as chat input
  - Automatically submits the prompt to generate the diagram

**Integration**:
- Connected to existing chat interface
- Leverages existing code2prompt-actions server action
- Seamlessly integrates with the diagram generation workflow

## Server Action Integration

### generatePromptFromCode
**Location**: `/src/app/actions/code2prompt-actions.ts`

The feature uses the existing server action that:
- Authenticates the user
- Validates input (repository URL, diagram type)
- Calls the Code2Prompt API
- Returns generated prompt or error details

**Input Parameters**:
```typescript
{
  repositoryUrl: string
  diagramType: DiagramType
  customInstructions?: string
}
```

**Supported Diagram Types**:
- `flowchart`: Process flows and decision trees
- `sequence`: Sequence diagrams for component interactions
- `erd`: Entity-Relationship Diagrams for database schemas
- `uml`: UML Class Diagrams for object-oriented structures

## User Experience Flow

1. **Initiation**: User clicks the Code icon (⌨️) in the chat input area
2. **Repository Type**: User selects "Public Repository" (Private is coming soon)
3. **URL Entry**: User enters GitHub repository URL
4. **Directory Selection**: Currently skipped - all files will be included
5. **Configuration**: User selects diagram type and optionally adds custom instructions
6. **Generation**: System calls Code2Prompt API to generate optimized prompt
7. **Automatic Submission**: Generated prompt is automatically submitted to create the diagram

## Design & Styling

### Color Theme Compatibility
- Fully compatible with both light and dark modes
- Uses semantic color tokens from the design system
- Proper contrast ratios for accessibility

### Visual Design
- Professional, elite appearance matching the app's aesthetic
- Smooth transitions and hover states
- Clear visual hierarchy with icons and typography
- Responsive layout adapting to different screen sizes

### shadcn/ui Components Used
- Dialog (with all sub-components)
- Button
- Input
- Label
- Textarea
- Proper use of design system tokens

## Technical Implementation Details

### State Management
- React hooks for local state
- Callback functions for event handling
- Proper cleanup on dialog close

### Error Handling
- Console logging for debugging
- TODO comments for future toast/notification implementation
- Graceful fallbacks for API failures

### Performance Optimizations
- useCallback hooks to prevent unnecessary re-renders
- Efficient state updates
- Minimal re-renders during dialog interactions

## Future Enhancements

### Phase 2: Directory Selection
- Integrate GitHub API for repository browsing
- Interactive file tree with checkboxes
- Support for .gitignore pattern filtering
- File size and count indicators

### Phase 3: Private Repository Support
- GitHub OAuth integration
- Personal access token management
- Secure credential storage
- Repository access validation

### Phase 4: Enhanced UX
- Toast notifications for success/error states
- Progress indicators during API calls
- Preview of selected files before generation
- Ability to edit generated prompt before submission

## Dependencies

### Required Environment Variables
- `CODE2PROMPT_SERVER_URL`: URL of the Code2Prompt API server
- `CODE2PROMPT_SERVER_API_KEY`: API key for authentication

### External APIs
- Code2Prompt API: Converts code repositories to optimized diagram prompts
- GitHub API (future): For directory browsing and private repository access

## Testing Considerations

1. **Public Repository Flow**: Test with various public GitHub repositories
2. **Diagram Types**: Verify all 4 diagram types generate appropriate prompts
3. **Custom Instructions**: Test with and without custom instructions
4. **Error Scenarios**: Test with invalid URLs, API failures, network issues
5. **Dark/Light Mode**: Verify visual appearance in both themes
6. **Credits**: Ensure button is properly disabled when no credits available

## Files Modified/Created

### Created
- `/src/components/chat/CodeUploadDialog.tsx` - Main dialog component

### Modified
- `/src/components/chat/ModernChatInput.tsx` - Added Code button
- `/src/components/chat/ChatInterface.tsx` - Added onTriggerCodeUpload prop
- `/src/components/DiagramChatPage.tsx` - Integrated dialog and handlers

## Notes

- The directory selection step is currently a placeholder
- Private repository support is disabled and marked as "Coming Soon"
- Error notifications currently use console.log (toast notifications planned)
- The feature leverages existing code2prompt-actions server action
- All UI components follow the established design system
- Full compatibility with existing diagram generation workflow
