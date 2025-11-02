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
 * @param userMessages - User messages to analyze for file attachments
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
 * Analyzes user messages to detect conversation type based on file attachments
 * 
 * @param messages - Array of messages to analyze
 * @returns The detected conversation type based on file attachments
 */
function detectConversationTypeFromMessages(messages: CustomUIMessage[]): ConversationType {
  // Look through all user messages for file attachments
  for (const message of messages) {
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

      // Determine type based on mediaType
      if (filePart.mediaType) {
        if (filePart.mediaType.startsWith('image/')) {
          return 'image';
        }
        
        if (filePart.mediaType === 'application/pdf') {
          return 'document';
        }
        
        // Other document types (Word, text, etc.)
        if (
          filePart.mediaType.startsWith('application/') ||
          filePart.mediaType.startsWith('text/')
        ) {
          return 'document';
        }
      }
      
      // Fallback: Check filename extension if mediaType is not available
      if (filePart.filename) {
        const filename = filePart.filename.toLowerCase();
        
        if (filename.match(/\.(jpg|jpeg|png|gif|bmp|svg|webp)$/)) {
          return 'image';
        }
        
        if (filename.match(/\.(pdf|doc|docx|txt|md|rtf)$/)) {
          return 'document';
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

