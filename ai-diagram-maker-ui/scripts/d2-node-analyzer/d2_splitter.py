"""
D2 Diagram Splitter
Handles automatic detection and splitting of multiple D2 diagrams
"""

from typing import List


def auto_split_diagrams(content: str) -> List[str]:
    """
    Automatically split content into separate diagrams by detecting title blocks
    or diagram boundaries
    
    Args:
        content: Full D2 code content potentially containing multiple diagrams
        
    Returns:
        List of individual diagram strings
    """
    lines = content.split('\n')
    diagrams = []
    current_diagram = []
    title_count = 0
    
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Detect start of a new title block
        if stripped.startswith('title:') and '{' in stripped:
            # If we already have content, this is a new diagram
            if current_diagram:
                diagram_text = '\n'.join(current_diagram).strip()
                if diagram_text:
                    diagrams.append(diagram_text)
                    title_count += 1
                current_diagram = []
            
            # Add this title line to new diagram
            current_diagram.append(line)
            i += 1
            continue
        
        current_diagram.append(line)
        i += 1
    
    # Add the last diagram
    if current_diagram:
        diagram_text = '\n'.join(current_diagram).strip()
        if diagram_text:
            diagrams.append(diagram_text)
    
    # If we only found 1 diagram but there are multiple title blocks in raw content,
    # try a different approach - look for ```d2 markers or standalone title: blocks
    if len(diagrams) <= 1:
        # Split on patterns that indicate new diagrams
        parts = []
        current = []
        
        for line in lines:
            stripped = line.strip()
            
            # New diagram indicators
            if (stripped == '```d2' or 
                stripped == '```' or 
                (stripped.startswith('title:') and not current)):
                
                if current:
                    text = '\n'.join(current).strip()
                    if text and text != '```' and text != '```d2':
                        parts.append(text)
                    current = []
            
            current.append(line)
        
        if current:
            text = '\n'.join(current).strip()
            if text and text != '```' and text != '```d2':
                parts.append(text)
        
        # Use parts if we found multiple
        if len(parts) > 1:
            diagrams = parts
    
    # If still no diagrams found, return the whole content as one
    if not diagrams:
        return [content.strip()]
    
    return diagrams


def filter_empty_diagrams(diagrams: List[str], min_lines: int = 3) -> List[str]:
    """
    Filter out empty or nearly empty diagrams
    
    Args:
        diagrams: List of diagram strings
        min_lines: Minimum number of non-empty lines required
        
    Returns:
        Filtered list of diagrams
    """
    return [d for d in diagrams if len([l for l in d.split('\n') if l.strip()]) > min_lines]
