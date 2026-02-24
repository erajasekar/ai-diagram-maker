# Icon Picker Popover Refactor

**Goal:** Replace the fixed-position absolute modal for icon picking with a Popover component (same pattern as `ColorThemePicker`), so the icon picker panel appears adjacent to the trigger button rather than floating at a hardcoded position.

---

## Background

The `ColorThemePicker` (`src/components/chat/ColorThemePicker.tsx`) uses the shadcn `Popover` component — a trigger button opens a panel anchored to it via `PopoverContent`. The icon picker currently uses a different pattern: a modal div at a hardcoded absolute position, decoupled from its trigger button.

---

## Current Architecture

In `DiagramChatPage.tsx`:

- `IconPickerModal` is rendered inside a hardcoded `absolute bottom-20 left-1/2 -translate-x-1/10 z-50` wrapper div, always mounted in the DOM, hidden via an `if (!isOpen) return null` guard inside the component itself.
- The trigger buttons (change icon / add icon) live in a separate `absolute bottom-2` div.
- `useIconPicker` hook manages `isOpen`, `openPicker`, and `closePicker` state.

---

## Proposed Architecture

Use a **controlled Popover** (`open={iconPicker.isOpen}` + `onOpenChange`) so the icon picker panel appears anchored above its trigger button, automatically positioned by Radix UI.

---

## Files to Change

### 1. `src/lib/types/icon-picker.types.ts`

Remove `isOpen: boolean` from `IconPickerModalProps` — the Popover handles visibility so the modal no longer needs this prop.

```ts
// Before
export interface IconPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectIcon: (iconUrl: string) => void;
  currentIconUrl?: string | null;
  nodeId?: string | null;
}

// After
export interface IconPickerModalProps {
  onClose: () => void;
  onSelectIcon: (iconUrl: string) => void;
  currentIconUrl?: string | null;
  nodeId?: string | null;
}
```

---

### 2. `src/components/diagram/icon-picker/IconPickerModal.tsx`

Three changes:

**a) Remove `isOpen` from props and the early-return guard:**
```tsx
// Remove these lines:
// isOpen,                      ← from destructuring
// if (!isOpen) return null;    ← guard at top of component
```

**b) Swap the `useEffect` dependency from `isOpen` to `nodeId`** — reset search state whenever a new node is selected:
```ts
// Before
useEffect(() => {
  if (isOpen) {
    resetState();
    if (currentIconUrl) {
      const iconName = extractIconNameFromUrl(currentIconUrl);
      if (iconName) setSearchQuery(iconName);
    }
  }
}, [isOpen, currentIconUrl, setSearchQuery, resetState]);

// After
useEffect(() => {
  resetState();
  if (currentIconUrl) {
    const iconName = extractIconNameFromUrl(currentIconUrl);
    if (iconName) setSearchQuery(iconName);
  }
}, [nodeId]); // eslint-disable-line react-hooks/exhaustive-deps
```

**c) Remove duplicate styling from the outer wrapper div** — `PopoverContent` already provides border, background, and shadow. Remove `border border-border bg-background shadow-2xl rounded-lg` from the outermost `<div>` in the return statement. Keep `w-[400px]` and `h-[450px]` (from `ICON_PICKER_UI_CONFIG`) on that same div or on an inner wrapper so the panel retains its size.

---

### 3. `src/components/DiagramChatPage.tsx`

**a) Add imports:**
```tsx
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
```

**b) Remove the separate floating modal div** (currently around lines 929–938):
```tsx
// DELETE this entire block:
{/* Icon Picker Modal - Always mounted ... */}
<div className={`absolute bottom-20 left-1/2 -translate-x-1/10 z-50 ${iconPicker.isOpen ? '' : 'pointer-events-none'}`}>
  <IconPickerModal
    isOpen={iconPicker.isOpen}
    onClose={iconPicker.closePicker}
    onSelectIcon={iconPicker.selectIcon}
    currentIconUrl={iconPicker.currentIconUrl}
    nodeId={iconPicker.selectedNodeId}
  />
</div>
```

**c) Wrap the "Change icon" button with a controlled Popover** (~lines 942–969).

The `ImageUp` button becomes the `PopoverTrigger`. The `IconPickerModal` goes inside `PopoverContent`. The `ImageOff` (delete) button remains a plain button outside the Popover.

```tsx
{viewMode === 'code' && d2Processor.selectedDiagramId && !fontSizeEditorOpen
  && d2Processor.selectedDiagramId !== lastIconUpdatedNodeId
  && nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId) && (
  <div className="absolute left-1/2 -translate-x-1/10 bottom-2 z-40 flex flex-col items-center pointer-events-none">
    <div className="bg-background rounded-lg shadow-lg border border-border p-2 flex justify-center gap-2 pointer-events-auto">
      <Popover
        open={iconPicker.isOpen}
        onOpenChange={(open) => {
          if (open) {
            const currentIconUrl = iconPicker.getCurrentIconUrl(
              d2Processor.selectedDiagramId!,
              d2Processor.editableD2Code
            );
            iconPicker.openPicker(d2Processor.selectedDiagramId!, currentIconUrl);
          } else {
            iconPicker.closePicker();
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button variant="outline" className="px-3 py-2" title="Change icon">
            <ImageUp className="w-5 h-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] h-[450px] p-0" side="top" align="center" sideOffset={8}>
          <IconPickerModal
            onClose={iconPicker.closePicker}
            onSelectIcon={iconPicker.selectIcon}
            currentIconUrl={iconPicker.currentIconUrl}
            nodeId={iconPicker.selectedNodeId}
          />
        </PopoverContent>
      </Popover>

      <Button
        onClick={() => {
          iconPicker.deleteIcon(d2Processor.selectedDiagramId || undefined);
          setLastIconUpdatedNodeId(d2Processor.selectedDiagramId);
        }}
        variant="destructive"
        className="px-3 py-2"
        title="Delete icon"
      >
        <ImageOff className="w-5 h-5" />
      </Button>
    </div>
  </div>
)}
```

**d) Wrap the "Add icon" button with a controlled Popover** (~lines 972–987). Same pattern, but `openPicker` is called with `null` for `currentIconUrl`:

```tsx
{viewMode === 'code' && d2Processor.selectedDiagramId && !fontSizeEditorOpen
  && d2Processor.selectedDiagramId !== lastIconUpdatedNodeId
  && !nodeHasIcon(d2Processor.editableD2Code, d2Processor.selectedDiagramId)
  && !hasChildren(d2Processor.editableD2Code, d2Processor.selectedDiagramId) && (
  <div className="absolute left-1/2 -translate-x-1/10 bottom-2 z-40 flex flex-col items-center pointer-events-none">
    <div className="bg-background rounded-lg shadow-lg border border-border p-2 flex justify-center gap-2 pointer-events-auto">
      <Popover
        open={iconPicker.isOpen}
        onOpenChange={(open) => {
          if (open) iconPicker.openPicker(d2Processor.selectedDiagramId!, null);
          else iconPicker.closePicker();
        }}
      >
        <PopoverTrigger asChild>
          <Button variant="outline" className="px-3 py-2" title="Add icon">
            <ImagePlus className="w-5 h-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] h-[450px] p-0" side="top" align="center" sideOffset={8}>
          <IconPickerModal
            onClose={iconPicker.closePicker}
            onSelectIcon={iconPicker.selectIcon}
            currentIconUrl={iconPicker.currentIconUrl}
            nodeId={iconPicker.selectedNodeId}
          />
        </PopoverContent>
      </Popover>
    </div>
  </div>
)}
```

---

## No Changes Needed

- `src/hooks/useIconPicker.ts` — `isOpen`, `openPicker`, and `closePicker` continue to drive the controlled Popover state unchanged.
- All icon-picker sub-components (`IconGrid`, `CategorySelector`, `IconSearchInput`, `IconCard`) — untouched.

---

## Behaviour Notes

- Clicking outside the popover or pressing `Escape` will call `onOpenChange(false)` → `closePicker()` automatically (Radix default behaviour).
- Selecting an icon calls `selectIcon` inside the hook, which internally calls `closePicker()`, setting `isOpen = false` and closing the Popover.
- The `X` close button inside `IconPickerModal` continues to call `onClose` (which maps to `iconPicker.closePicker`).
- Search/category state inside the modal resets whenever a different node is selected (`nodeId` changes), rather than on every open/close cycle.
