/**
 * Conversation Type Detector
 * 
 * Determines the type of conversation based on how the diagram was created:
 * - 'code': Created from code repository using CodeUploadDialog
 * - 'image': Created from uploaded image file
 * - 'document': Created from uploaded PDF or document
 * - 'text': Default text-based conversation
 */

import { type CustomUIMessage } from '@/types/message-metadata';

export type ConversationType = 'text' | 'image' | 'document' | 'code';

/**
 * Detects the conversation type based on code2prompt metadata and user messages
 * 
 * @param hasCode2PromptMetadata - Whether code2prompt metadata is present (indicates code upload)
 * @param userMessages - User messages to analyze for file attachments (optimized to check most recent first)
 * @returns The detected conversation type
 */
export function detectConversationType(
  hasCode2PromptMetadata: boolean,
  userMessages: CustomUIMessage[]
): ConversationType {
  // Priority 1: Check if diagram was created from code repository
  if (hasCode2PromptMetadata) {
    console.log('RAJA: Detected conversationType=code (code2prompt metadata present)');
    return 'code';
  }

  // Priority 2: Check user messages for file attachments
  // Optimized: Checks in reverse order with early returns
  const conversationType = detectConversationTypeFromMessages(userMessages);
  if (conversationType !== 'text') {
    console.log(`RAJA: Detected conversationType=${conversationType} from file attachments`);
    return conversationType;
  }

  // Default: Text-based conversation
  console.log('RAJA: Using default conversationType=text');
  return 'text';
}

/**
 * Fast-path detection: Only check a single message for attachments
 * Use this when you only have the triggering message available
 * 
 * @param hasCode2PromptMetadata - Whether code2prompt metadata is present
 * @param lastUserMessage - The specific user message to check (typically the triggering message)
 * @returns The detected conversation type
 */
export function detectConversationTypeFromSingleMessage(
  hasCode2PromptMetadata: boolean,
  lastUserMessage?: CustomUIMessage
): ConversationType {
  // Priority 1: Check if diagram was created from code repository
  if (hasCode2PromptMetadata) {
    return 'code';
  }

  // Priority 2: Check the single message for file attachments
  if (lastUserMessage && lastUserMessage.role === 'user' && lastUserMessage.parts) {
    for (const part of lastUserMessage.parts) {
      if (part.type === 'file') {
        const filePart = part as { 
          type: 'file'; 
          url: string; 
          filename?: string; 
          mediaType?: string 
        };

        // Check mediaType first
        if (filePart.mediaType) {
          if (filePart.mediaType.startsWith('image/')) return 'image';
          if (filePart.mediaType === 'application/pdf') return 'document';
          if (filePart.mediaType.startsWith('application/') || 
              filePart.mediaType.startsWith('text/')) return 'document';
        }
        
        // Fallback to filename
        if (filePart.filename) {
          const filename = filePart.filename.toLowerCase();
          if (filename.match(/\.(jpg|jpeg|png|gif|bmp|svg|webp)$/)) return 'image';
          if (filename.match(/\.(pdf|doc|docx|txt|md|rtf)$/)) return 'document';
        }
      }
    }
  }

  return 'text';
}

/**
 * Analyzes user messages to detect conversation type based on file attachments
 * Optimized to check in reverse order (most recent first) and early return
 * 
 * @param messages - Array of messages to analyze
 * @returns The detected conversation type based on file attachments
 */
function detectConversationTypeFromMessages(messages: CustomUIMessage[]): ConversationType {
  // Optimize: Check messages in reverse order (most recent first) with early return
  // This is more efficient as recent attachments are more relevant
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    
    if (message.role !== 'user' || !message.parts) {
      continue;
    }

    // Check for file parts
    for (const part of message.parts) {
      if (part.type !== 'file') {
        continue;
      }

      // Type assertion for file part
      const filePart = part as { 
        type: 'file'; 
        url: string; 
        filename?: string; 
        mediaType?: string 
      };

      // Determine type based on mediaType (with early returns)
      if (filePart.mediaType) {
        if (filePart.mediaType.startsWith('image/')) {
          return 'image'; // Early return
        }
        
        if (filePart.mediaType === 'application/pdf') {
          return 'document'; // Early return
        }
        
        // Other document types (Word, text, etc.)
        if (
          filePart.mediaType.startsWith('application/') ||
          filePart.mediaType.startsWith('text/')
        ) {
          return 'document'; // Early return
        }
      }
      
      // Fallback: Check filename extension if mediaType is not available
      if (filePart.filename) {
        const filename = filePart.filename.toLowerCase();
        
        if (filename.match(/\.(jpg|jpeg|png|gif|bmp|svg|webp)$/)) {
          return 'image'; // Early return
        }
        
        if (filename.match(/\.(pdf|doc|docx|txt|md|rtf)$/)) {
          return 'document'; // Early return
        }
      }
    }
  }

  return 'text';
}

/**
 * Gets a human-readable label for a conversation type
 * 
 * @param type - The conversation type
 * @returns Human-readable label
 */
export function getConversationTypeLabel(type: ConversationType): string {
  switch (type) {
    case 'code':
      return 'Code Repository';
    case 'image':
      return 'Image Upload';
    case 'document':
      return 'Document Upload';
    case 'text':
      return 'Text Conversation';
    default:
      return 'Unknown';
  }
}

