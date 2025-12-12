# Add More Repositories Feature - UX Design Mockup

**Date**: December 12, 2025  
**Feature**: Repository Selection Enhancement  
**Status**: Design Specification

---

## Current UI (Before Enhancement)

### Repository Selection Step

```
┌─────────────────────────────────────────────────────────────────┐
│  ℹ️  Select Private Repository                                  │
│  Choose from your connected GitHub repositories                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Repository                                    🔄 Refresh         │
│  ┌──────────────────────────────────────────┐                   │
│  │ erajasekar/my-private-repo        🔒     │ ▼                 │
│  └──────────────────────────────────────────┘                   │
│                                                                   │
│  1 private, 0 public repositories                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  🐙 Connect Another Account                                      │
│  Add repositories from a different GitHub account or org        │
│                                                                   │
│  [Connect Another Account]                                       │
└─────────────────────────────────────────────────────────────────┘
```

**Problem**: No way to add more repos from existing connection!

---

## Enhanced UI (After Implementation)

### Repository Selection Step

```
┌─────────────────────────────────────────────────────────────────┐
│  ℹ️  Select Private Repository                                  │
│  Choose from your connected GitHub repositories                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                         ↑                                        │
│                         NEW LINK!                                │
│  ┌──────────────────────────────────────────┐                   │
│  │ erajasekar/my-private-repo        🔒     │ ▼                 │
│  └──────────────────────────────────────────┘                   │
│                                                                   │
│  1 private, 0 public repositories                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  ℹ️  Need a repository that's not listed?                        │
│  Click "Add More Repositories" → Select repos on GitHub →       │
│  Save → Click "Refresh"                                          │
│     ↑                                                             │
│     NEW GUIDANCE!                                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  🐙 Connect Another Account                                      │
│  Add repositories from a different GitHub account or org        │
│                                                                   │
│  [Connect Another Account]                                       │
└─────────────────────────────────────────────────────────────────┘
```

**Enhancement**: Clear path to add repos from existing connection!

---

## Interaction Flow

### Step 1: User Clicks "Add More Repositories"

```
┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                         ↑                                        │
│                     [CLICK HERE]                                 │
│  ┌──────────────────────────────────────────┐                   │
│  │ Select repository                        │ ▼                 │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘

                        ↓
        Opens in new window/tab
                        ↓
```

### Step 2: GitHub Installation Settings Page Opens

```
┌──────────────────────────────────────────────────────────────────────┐
│  GitHub  [github.com/settings/installations/99170317]                │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  AI Diagram Maker                                                    │
│  ═══════════════════                                                 │
│                                                                       │
│  Repository access                                                   │
│                                                                       │
│  ○ All repositories                                                  │
│  ● Only select repositories (3 selected)                             │
│                                                                       │
│    ☑ erajasekar/my-private-repo                                      │
│    ☐ erajasekar/another-repo          ← User checks this            │
│    ☐ erajasekar/third-repo            ← And this                    │
│                                                                       │
│  [Save]  [Cancel]                                                    │
│    ↑                                                                  │
│  User clicks here                                                    │
└──────────────────────────────────────────────────────────────────────┘
```

**User Action**: Select additional repositories and click "Save"

### Step 3: User Returns to App and Clicks "Refresh"

```
┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                                                     ↑             │
│                                                [CLICK HERE]       │
│  ┌──────────────────────────────────────────┐                   │
│  │ erajasekar/my-private-repo        🔒     │ ▼                 │
│  └──────────────────────────────────────────┘                   │
│                                                                   │
│  1 private, 0 public repositories                                │
└─────────────────────────────────────────────────────────────────┘

                        ↓
              Syncing repositories from GitHub...
                        ↓
```

### Step 4: New Repositories Appear in Dropdown

```
┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                                                                   │
│  ┌──────────────────────────────────────────┐                   │
│  │ erajasekar/my-private-repo        🔒     │ ▼                 │
│  ├──────────────────────────────────────────┤                   │
│  │ erajasekar/another-repo           🔒     │ ← NEW!            │
│  │ erajasekar/third-repo             🔒     │ ← NEW!            │
│  └──────────────────────────────────────────┘                   │
│                                                                   │
│  3 private, 0 public repositories          ← Updated count       │
└─────────────────────────────────────────────────────────────────┘

✅ Success!  Repositories synced
   Latest repositories from GitHub are now available
```

**Result**: New repositories immediately available for selection!

---

## Tooltip Enhancement

### "Refresh" Button Hover State

```
┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                                                     ↑             │
│                                              ┌──────────────────┐│
│                                              │ Sync newly added ││
│                                              │ repositories     ││
│                                              │ from GitHub      ││
│                                              └──────────────────┘│
│  ┌──────────────────────────────────────────┐                   │
│  │ Select repository                        │ ▼                 │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

**Enhancement**: Clear explanation of what "Refresh" does

---

## Loading States

### During Repository Sync

```
┌─────────────────────────────────────────────────────────────────┐
│  Repository         🔗 Add More Repositories    🔄 Refresh       │
│                                                  ⟳ (spinning)    │
│  ┌──────────────────────────────────────────┐                   │
│  │ Select repository                        │ ▼                 │
│  └──────────────────────────────────────────┘                   │
│                                                                   │
│  ⏳ Syncing repositories from GitHub...                          │
└─────────────────────────────────────────────────────────────────┘
```

### Success State (Toast Notification)

```
                                          ┌─────────────────────────┐
                                          │ ✅ Repositories synced  │
                                          │ Latest repositories     │
                                          │ from GitHub are now     │
                                          │ available               │
                                          └─────────────────────────┘
```

### Error State (Toast Notification)

```
                                          ┌─────────────────────────┐
                                          │ ❌ Failed to sync       │
                                          │ repositories            │
                                          │ Please try again        │
                                          └─────────────────────────┘
```

---

## Component Hierarchy

```
RepoSelectionStep
├── Alert (Info banner)
├── Card (Repository selector container)
│   └── RepositorySelector
│       ├── Label
│       ├── Link ("Add More Repositories") ← NEW!
│       ├── Tooltip (Refresh button) ← ENHANCED!
│       │   └── Button (Refresh)
│       ├── Select (Repository dropdown)
│       └── Text (Repository count)
├── Alert (User guidance) ← NEW!
└── Card (Connect another account)
    └── Button (Connect Another Account)
```

---

## Responsive Design

### Desktop (>768px)

```
Repository    🔗 Add More Repositories    🔄 Refresh
```

All elements in single row, plenty of space

### Tablet (768px)

```
Repository         🔗 Add More    🔄 Refresh
```

Abbreviated "Add More" text

### Mobile (<640px)

```
Repository                    🔄

🔗 Add More Repositories
```

Stacked layout, link on separate line

---

## Accessibility

### Keyboard Navigation

1. **Tab** → Focus "Add More Repositories" link
2. **Enter/Space** → Opens GitHub settings in new window
3. **Tab** → Focus "Refresh" button
4. **Enter/Space** → Triggers repository sync

### Screen Reader

```html
<a 
  href="#" 
  onClick={handleAddMoreRepos}
  aria-label="Open GitHub installation settings to add more repositories"
>
  <ExternalLink className="size-3 mr-1" aria-hidden="true" />
  Add More Repositories
</a>
```

### Color Contrast

- Link text: `text-muted-foreground` (WCAG AA compliant)
- Hover state: Underline + slight color change
- Focus state: Clear focus ring (2px solid)

---

## Edge Cases UI

### Case 1: No Installation ID Found

```
┌─────────────────────────────────────────────────────────────────┐
│  ❌ Error                                                        │
│  Unable to open GitHub settings. Installation ID not found.     │
│  Please try reconnecting your GitHub account.                   │
└─────────────────────────────────────────────────────────────────┘
```

### Case 2: Popup Blocked by Browser

```
User clicks "Add More Repositories"
         ↓
Popup blocked!
         ↓
Fallback to same window navigation
         ↓
GitHub settings opens in same tab
```

**Fallback Code**:
```javascript
const newWindow = window.open(url, '_blank', '...');
if (!newWindow) {
  // Popup blocked - fallback
  window.location.href = url;
}
```

### Case 3: Network Error During Refresh

```
┌─────────────────────────────────────────────────────────────────┐
│  ❌ Failed to sync repositories                                 │
│  Unable to connect to GitHub. Please check your connection      │
│  and try again.                                                  │
│                                                                   │
│  [Retry]                                                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## Animation & Transitions

### Link Hover Animation

```css
.add-more-link {
  transition: color 0.2s ease;
  text-decoration: none;
}

.add-more-link:hover {
  color: var(--primary);
  text-decoration: underline;
}
```

### Refresh Button Spin

```css
.refresh-icon.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
```

### Dropdown Update Animation

```css
.repository-dropdown {
  transition: max-height 0.3s ease;
}

.repository-item.new {
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

---

## Testing Scenarios

### Visual Testing Checklist

- [ ] "Add More Repositories" link visible and clickable
- [ ] Link positioned correctly next to "Refresh" button
- [ ] External link icon displayed
- [ ] Hover state works (underline + color change)
- [ ] Tooltip appears on "Refresh" button hover
- [ ] Guidance alert displays correct workflow
- [ ] Loading spinner animates during sync
- [ ] Success toast appears after sync
- [ ] Error toast appears on failure
- [ ] Dropdown updates with new repos
- [ ] Repository count updates correctly

### Interaction Testing Checklist

- [ ] Click "Add More Repositories" → GitHub opens in new window
- [ ] Popup blocked → Falls back to same window
- [ ] Click "Refresh" → Loading state shows
- [ ] Repositories sync successfully → Dropdown updates
- [ ] New repos appear in correct order (alphabetical)
- [ ] Private/public badges show correctly
- [ ] Toast notifications auto-dismiss after 5 seconds

### Cross-Browser Testing

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

---

## Design Tokens

### Colors

```javascript
// Link
--link-color: hsl(var(--muted-foreground))
--link-hover-color: hsl(var(--primary))

// Guidance alert
--alert-bg: hsl(var(--primary) / 0.05)
--alert-border: hsl(var(--primary) / 0.2)
--alert-icon: hsl(var(--primary))

// Success toast
--toast-success-bg: hsl(142, 76%, 36%)
--toast-success-text: hsl(0, 0%, 100%)

// Error toast
--toast-error-bg: hsl(0, 72%, 51%)
--toast-error-text: hsl(0, 0%, 100%)
```

### Typography

```javascript
// Link
font-size: 0.75rem (12px)
font-weight: 400 (regular)
line-height: 1rem (16px)

// Guidance alert
font-size: 0.75rem (12px)
font-weight: 400 (regular)
line-height: 1rem (16px)

// Loading text
font-size: 0.75rem (12px)
font-weight: 400 (regular)
color: hsl(var(--muted-foreground))
```

### Spacing

```javascript
// Link spacing
gap: 0.25rem (4px) // between icon and text
padding: 0.25rem 0.5rem (4px 8px)

// Guidance alert
padding: 1rem (16px)
margin-top: 1rem (16px)
margin-bottom: 1rem (16px)

// Button spacing
gap: 0.5rem (8px) // between buttons
```

---

## Implementation Priority

### High Priority (Must Have)

1. ✅ "Add More Repositories" link (T022f)
2. ✅ GitHub settings URL handler (T022g)
3. ✅ Refresh button functionality (already exists)

### Medium Priority (Should Have)

4. ✅ User guidance alert (T022h)
5. ✅ Refresh button tooltip (T022i)
6. ✅ Loading state with feedback (T022k)

### Low Priority (Nice to Have)

7. ⏳ Advanced animations
8. ⏳ Keyboard shortcuts
9. ⏳ Analytics tracking

---

## Success Metrics

### Usability Goals

- **Discoverability**: 90%+ users find "Add More Repositories" link without help
- **Understanding**: 85%+ users understand workflow from guidance text
- **Success Rate**: 90%+ users successfully add repos on first attempt
- **Time to Complete**: <2 minutes from clicking link to seeing new repo

### Technical Goals

- **Render Performance**: <100ms to display updated dropdown
- **API Response Time**: <2 seconds for repository sync
- **Error Rate**: <1% of refresh operations fail
- **Accessibility Score**: 100% WCAG AA compliance

---

## Conclusion

This UX enhancement provides a **clear, guided workflow** for users to add more repositories from existing GitHub connections without reconnecting. The design is:

✅ **Intuitive** - Clear labels and guidance  
✅ **Efficient** - 4-step process, <2 minutes  
✅ **Accessible** - Keyboard navigation, screen reader support  
✅ **Reliable** - Fallbacks for edge cases  
✅ **Consistent** - Matches existing UI patterns  

**Ready for implementation!** 🚀
