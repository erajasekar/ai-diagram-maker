# Conversation Type Detection - Debug Guide

## Debug Logging Added

Comprehensive debug logging has been added to troubleshoot conversation type detection issues.

## How to Troubleshoot

### Step 1: Open Browser Console
1. Open your browser's Developer Tools (F12 or Cmd+Option+I)
2. Go to the Console tab
3. Filter by "RAJA" to see only our debug logs

### Step 2: Upload an Image and Create Diagram
1. Click the attach button (paperclip icon)
2. Select an image file (jpg, png, etc.)
3. Type a message like "create a diagram from this image"
4. Send the message
5. Wait for the diagram to be generated

### Step 3: Check the Debug Logs

Look for these key log messages in order:

#### 1. Function Call Log
```
RAJA: detectConversationType called
```
This shows:
- `hasCode2PromptMetadata`: Should be `false` for image uploads
- `totalMessages`: Total number of messages
- `userMessages`: Array of messages with their parts

**Check**: Are your messages showing up? Do they have `parts`?

#### 2. Message Iteration Log
```
RAJA: detectConversationTypeFromMessages - checking messages in reverse order
```

For each message:
```
RAJA: Checking message 2 (from end): { role: 'user', hasParts: true, partsLength: 2 }
```

**Check**: Are user messages being found? Do they have parts?

#### 3. Part Checking Log
```
RAJA: Checking part 0 of message 2: { type: 'file', hasUrl: true, hasMediaType: true, hasFilename: true }
```

**Check**: Is `type: 'file'` showing up? Are `hasMediaType` and `hasFilename` true?

#### 4. File Part Found Log
```
RAJA: Found file part! { url: 'blob:...', filename: 'image.png', mediaType: 'image/png' }
```

**Critical Check**: 
- Does `mediaType` exist and is it correct? (should be `'image/png'`, `'image/jpeg'`, etc.)
- Does `filename` exist?

#### 5. Detection Result Log
```
RAJA: ✅ Detected IMAGE from mediaType
RAJA: Detected conversationType=image from file attachments
```

**Expected**: Should show "IMAGE" for image files, "DOCUMENT" for PDFs/docs

#### 6. Final Result Log
```
RAJA: Using default conversationType=text (no attachments found)
```

**Problem**: If you see this instead of the detection above, files aren't being found!

## Common Issues and Solutions

### Issue 1: "No messages found" or "totalMessages: 0"
**Problem**: Messages aren't being passed to the detection function

**Solution**: Check `useChatInterface.ts` - make sure `messages` array is being passed:
```typescript
onSaveDiagram(..., messages) // Should pass full messages array
```

### Issue 2: "Skipping message - not user or no parts"
**Problem**: Messages don't have the expected structure

**Solution**: Check message format - should have:
- `role: 'user'`
- `parts: [...]` array

### Issue 3: "Part type is 'text' not 'file'"
**Problem**: File attachments aren't being stored as `type: 'file'` parts

**Solution**: Check how files are being attached in the chat. The AI SDK should convert them to file parts. Check `useChatInterface.ts` `handleSubmit` function.

### Issue 4: "Found file part but no mediaType or filename"
**Problem**: File part exists but missing metadata

**Solution**: 
1. Check if the AI SDK is properly setting `mediaType` on file parts
2. Check browser file upload - does it include MIME type?
3. Add fallback to check `filename` extension

### Issue 5: "mediaType is wrong" (e.g., 'application/octet-stream')
**Problem**: Browser/server not detecting correct MIME type

**Solution**: Use filename extension as fallback (already implemented)

### Issue 6: Detection works but still saves as 'text'
**Problem**: Detected type isn't being passed to database

**Solution**: Check `useD2CodeProcessor.ts` - ensure `conversationType` is included in `actionData`:
```typescript
conversationType, // Should be passed to action
```

## Expected Log Flow for Image Upload

For a successful image upload detection, you should see:

```
RAJA: detectConversationType called { 
  hasCode2PromptMetadata: false, 
  totalMessages: 2,
  userMessages: [
    { role: 'user', partsCount: 2, parts: [...] }
  ]
}
RAJA: detectConversationTypeFromMessages - checking messages in reverse order
RAJA: Checking message 1 (from end): { role: 'user', hasParts: true, partsLength: 2 }
RAJA: Checking part 0 of message 1: { type: 'text', ... }
RAJA: Part 0 is not a file, type=text
RAJA: Checking part 1 of message 1: { type: 'file', hasMediaType: true, hasFilename: true }
RAJA: Found file part! { url: 'blob:...', filename: 'diagram.png', mediaType: 'image/png' }
RAJA: Checking mediaType: image/png
RAJA: ✅ Detected IMAGE from mediaType
RAJA: Detected conversationType=image from file attachments
```

## Verification in Database

After successful detection, verify in database:

```sql
SELECT id, prompt, conversationType, createdAt 
FROM "DiagramConversation" 
ORDER BY createdAt DESC 
LIMIT 10;
```

Expected:
- Image uploads: `conversationType = 'image'`
- PDF uploads: `conversationType = 'document'`
- Code repos: `conversationType = 'code'`
- Text prompts: `conversationType = 'text'`

## Next Steps Based on Debug Output

### If messages are empty:
→ Problem is in `useChatInterface.ts` - messages not being passed

### If parts array is empty:
→ Problem is in message creation - files not being added as parts

### If file parts have wrong type:
→ Problem is in AI SDK or file handling - check how files are uploaded

### If mediaType is missing:
→ Browser or upload issue - use filename fallback

### If detection works but DB shows 'text':
→ Problem in `useD2CodeProcessor.ts` - conversationType not being passed to action

## Temporary Fix

If you need an immediate workaround, you can manually set the type in the database:

```sql
UPDATE "DiagramConversation" 
SET "conversationType" = 'image' 
WHERE id = 'conversation_id_here';
```

But this doesn't fix the root cause - use debug logs to find the real issue!

