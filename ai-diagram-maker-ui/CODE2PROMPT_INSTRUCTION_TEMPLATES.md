# Code2Prompt Instruction Templates

## Overview

The Code2Prompt feature now includes a built-in template system that provides pre-configured instructions for different diagram types. This makes it easier for users to generate diagrams from code repositories without having to write custom instructions every time.

## Features

### 1. **Template Configuration File**
- **Location**: `/src/config/code2prompt-instructions-templates.json`
- **Structure**: JSON file organized by diagram type
- **Easy to Extend**: Simply add new templates to the JSON file

### 2. **Template Selection UI**
- **Dropdown Menu**: Compact dropdown button positioned next to the Instructions label
- **Auto-Selection**: First template (marked with `isDefault: true`) is automatically selected when a diagram type is chosen
- **Template Options**: Users can choose from built-in templates or select "Custom Instructions" via dropdown
- **Visual Feedback**: Selected template shown in button text with checkmark in dropdown menu
- **Professional Design**: Elite UI with icons, smooth transitions, and proper dark/light mode support
- **Space Efficient**: Dropdown design scales well with multiple templates without cluttering the UI

### 3. **Smart Dependency Handling**
- **Diagram Type → Templates**: Templates are automatically filtered based on selected diagram type
- **Template → Instructions**: Selecting a template auto-fills the instructions textarea
- **Custom Mode**: Users can switch to custom mode to write their own instructions
- **Auto-Switch**: If user starts typing in a template-filled textarea, it automatically switches to custom mode

## Template Structure

Each template in the JSON file has the following structure:

```json
{
  "id": "unique-template-id",
  "name": "Template Display Name",
  "description": "Short description of what this template does",
  "instructions": "The actual instructions text that will be used",
  "isDefault": true
}
```

### Current Templates

#### Flowchart
- **Simple Flowchart**: Focus on main execution paths and key decision points

#### ERD (Entity Relationship Diagram)
- **Simple ERD**: Focus on main entities and direct relationships

#### UML Class Diagram
- **Simple UML Class Diagram**: Focus on main classes and their relationships

#### Sequence Diagram
- **Simple Sequence Diagram**: Focus on main actors and key message flows

#### Network Architecture
- **Simple Network Architecture**: Focus on main network components and connections

#### System Architecture
- **Simple System Architecture**: Focus on main system components and interactions

## User Experience Flow

1. **Select Diagram Type**: User chooses the type of diagram they want to generate
2. **Template Auto-Selected**: The default template for that diagram type is automatically selected and instructions are filled
3. **Template Dropdown Appears**: A compact dropdown button appears next to the Instructions label showing the current template
4. **Template Selection (Optional)**: User can click the dropdown to browse and select different templates
5. **Custom Instructions (Optional)**: User can select "Custom Instructions" from dropdown to write their own (clears the textarea)
6. **Generate**: User proceeds to generate the diagram with the selected instructions

## UX Features

### Visual Design
- **Dropdown Button**: Compact button with Sparkles icon showing current template name
- **Dropdown Menu**: Clean menu with template name, description, and checkmark for selected item
- **Icon System**: 
  - `Sparkles` icon in dropdown button
  - `FileText` icon in dropdown menu header
  - `Check` icon for selected template
  - `ChevronDown` icon indicating dropdown
- **Hover States**: Smooth transitions on hover for dropdown items
- **Dark Mode**: Full support for light and dark themes
- **Compact Layout**: Dropdown positioned next to Instructions label, saving vertical space

### Smart Interactions
- **Disabled State**: Instructions textarea is disabled and visually muted when using a template
- **Clear on Custom**: Selecting "Custom Instructions" clears the textarea with helpful placeholder
- **Placeholder Text**: Dynamic placeholder provides examples when in custom mode
- **Helper Text**: Contextual help text below textarea explains current mode
- **Auto-Switch**: Typing in template mode automatically switches to custom mode

### Accessibility
- **Keyboard Navigation**: Dropdown menu is fully keyboard accessible
- **Clear Labels**: Proper labels with required field indicators
- **Visual Hierarchy**: Clean layout with dropdown next to label for easy discovery
- **Screen Reader Friendly**: Proper ARIA labels and semantic HTML

## Adding New Templates

To add new templates, simply edit `/src/config/code2prompt-instructions-templates.json`:

```json
{
  "flowchart": [
    {
      "id": "simple-flowchart",
      "name": "Simple Flowchart",
      "description": "Focus on main execution paths and key decision points",
      "instructions": "Create a SIMPLE flowchart...",
      "isDefault": true
    },
    {
      "id": "detailed-flowchart",
      "name": "Detailed Flowchart",
      "description": "Include sub-steps and implementation details",
      "instructions": "Create a DETAILED flowchart...",
      "isDefault": false
    }
  ]
}
```

**Important**: 
- The first template in each array should have `isDefault: true`
- Template IDs must be unique within each diagram type
- Use descriptive names and descriptions for better UX

## Technical Implementation

### Files Modified/Created

1. **`/src/config/code2prompt-instructions-templates.json`**
   - Template configuration file
   - Easy to edit and extend

2. **`/src/config/code2prompt-instructions-templates.ts`**
   - TypeScript interfaces and utility functions
   - Functions: `getTemplatesForDiagramType()`, `getDefaultTemplate()`, `getTemplateById()`

3. **`/src/components/chat/code-upload/DiagramConfigStep.tsx`**
   - Updated to include dropdown-based template selection UI
   - State management for template selection
   - Smart dependency handling between diagram type and templates
   - Helper function `getSelectedTemplateName()` for dropdown button text

### State Management

The component manages the following state:
- `selectedTemplateId`: Currently selected template ID
- `availableTemplates`: Templates available for the selected diagram type
- `isCustom`: Whether user is in custom instructions mode

### Effect Hooks

```typescript
useEffect(() => {
  if (diagramType) {
    const templates = getTemplatesForDiagramType(diagramType);
    setAvailableTemplates(templates);
    
    // Auto-select default template
    const defaultTemplate = getDefaultTemplate(diagramType);
    if (defaultTemplate) {
      setSelectedTemplateId(defaultTemplate.id);
      setIsCustom(false);
      onInstructionsChange(defaultTemplate.instructions);
    }
  }
}, [diagramType, onInstructionsChange]);
```

This ensures templates are updated whenever the diagram type changes.

## Benefits

1. **Better UX**: Users don't need to write instructions from scratch
2. **Consistency**: Standardized instructions lead to better diagram quality
3. **Flexibility**: Users can still write custom instructions when needed
4. **Maintainability**: All templates in one JSON file, easy to update
5. **Extensibility**: Adding new templates is as simple as editing JSON
6. **Professional**: Elite dropdown UI that matches the app's design system
7. **Scalable**: Dropdown design handles multiple templates without UI clutter
8. **Clear Workflow**: Selecting "Custom Instructions" clears textarea with helpful placeholder

## Future Enhancements

Potential improvements for future versions:

1. **More Templates**: Add multiple templates per diagram type (e.g., "Simple", "Detailed", "Comprehensive")
2. **Template Preview**: Show a preview of what the template generates
3. **User Templates**: Allow users to save their own custom templates
4. **Template Sharing**: Community-contributed templates
5. **Template Categories**: Organize templates by use case (e.g., "Backend", "Frontend", "Database")
6. **Template Search**: Search/filter templates by keywords
7. **Template Ratings**: User ratings and feedback on templates

## Design Principles Followed

- ✅ **Reuse Existing Code**: Used existing shadcn components (Label, Textarea, Button)
- ✅ **Shadcn Components**: All UI controls use shadcn for consistency
- ✅ **Theme Consistency**: Follows app's color palette with primary colors
- ✅ **Professional UI**: Clean, polished design with proper spacing and transitions
- ✅ **Maintainable**: Modular code with clear separation of concerns
- ✅ **Type Safety**: Full TypeScript support with proper interfaces
