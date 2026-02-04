/**
 * D2 Diagram Splitter
 * Handles automatic detection and splitting of multiple D2 diagrams
 */

/**
 * Automatically split content into separate diagrams by detecting title blocks
 * or diagram boundaries
 */
export function autoSplitDiagrams(content: string): string[] {
  const lines = content.split('\n');
  const diagrams: string[] = [];
  let currentDiagram: string[] = [];
  let titleCount = 0;
  
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const stripped = line.trim();
    
    // Detect start of a new title block
    if (stripped.startsWith('title:') && stripped.includes('{')) {
      // If we already have content, this is a new diagram
      if (currentDiagram.length > 0) {
        const diagramText = currentDiagram.join('\n').trim();
        if (diagramText) {
          diagrams.push(diagramText);
          titleCount += 1;
        }
        currentDiagram = [];
      }
      
      // Add this title line to new diagram
      currentDiagram.push(line);
      i += 1;
      continue;
    }
    
    currentDiagram.push(line);
    i += 1;
  }
  
  // Add the last diagram
  if (currentDiagram.length > 0) {
    const diagramText = currentDiagram.join('\n').trim();
    if (diagramText) {
      diagrams.push(diagramText);
    }
  }
  
  // If we only found 1 diagram but there are multiple title blocks in raw content,
  // try a different approach - look for ```d2 markers or standalone title: blocks
  if (diagrams.length <= 1) {
    // Split on patterns that indicate new diagrams
    const parts: string[] = [];
    let current: string[] = [];
    
    for (const line of lines) {
      const stripped = line.trim();
      
      // New diagram indicators
      if (stripped === '```d2' || 
          stripped === '```' || 
          (stripped.startsWith('title:') && current.length === 0)) {
        
        if (current.length > 0) {
          const text = current.join('\n').trim();
          if (text && text !== '```' && text !== '```d2') {
            parts.push(text);
          }
          current = [];
        }
      }
      
      current.push(line);
    }
    
    if (current.length > 0) {
      const text = current.join('\n').trim();
      if (text && text !== '```' && text !== '```d2') {
        parts.push(text);
      }
    }
    
    // Use parts if we found multiple
    if (parts.length > 1) {
      return parts;
    }
  }
  
  // If still no diagrams found, return the whole content as one
  if (diagrams.length === 0) {
    return [content.trim()];
  }
  
  return diagrams;
}

/**
 * Filter out empty or nearly empty diagrams
 */
export function filterEmptyDiagrams(diagrams: string[], minLines: number = 3): string[] {
  return diagrams.filter(d => {
    const nonEmptyLines = d.split('\n').filter(l => l.trim()).length;
    return nonEmptyLines > minLines;
  });
}
