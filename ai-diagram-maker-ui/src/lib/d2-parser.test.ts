import { describe, it, expect } from 'vitest';
import { isD2CodeComplete, parseD2Code, extractTitleFromD2Code } from './d2-parser';

describe('D2 Parser', () => {
  describe('isD2CodeComplete', () => {
    describe('Basic D2 syntax', () => {
      it('should return true for simple complete D2 code', () => {
        const d2Code = `direction: right
x -> y`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return true for empty string', () => {
        expect(isD2CodeComplete('')).toBe(true);
      });

      it('should return true for whitespace only', () => {
        expect(isD2CodeComplete('   \n  \n  ')).toBe(true);
      });
    });

    describe('Curly brace handling', () => {
      it('should return false for incomplete single block', () => {
        const d2Code = `x: Node X {
  shape: rectangle`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return true for complete single block', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  style.fill: "#E3F2FD"
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return false for incomplete nested blocks', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  style.fill: "#E3F2FD"
  z: {
    a -> b`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return true for complete nested blocks', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  style.fill: "#E3F2FD"
  z: {
    a -> b
  }
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return false for multiple incomplete blocks', () => {
        const d2Code = `x: Node X {
  shape: rectangle
}
y: Node Y {
  shape: circle`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return true for multiple complete blocks', () => {
        const d2Code = `x: Node X {
  shape: rectangle
}
y: Node Y {
  shape: circle
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle deeply nested blocks', () => {
        const d2Code = `a: {
  b: {
    c: {
      d -> e
    }
  }
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return false for unbalanced braces (extra opening)', () => {
        const d2Code = `x: {
  y: {
    z: rectangle
  }`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return false for unbalanced braces (extra closing)', () => {
        const d2Code = `x: {
  y: rectangle
}}`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });
    });

    describe('Single pipe block handling', () => {
      it('should return false for incomplete single pipe block', () => {
        const d2Code = `explanation: |md
  # I can do headers
  - lists`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return true for complete single pipe block', () => {
        const d2Code = `explanation: |md
  # I can do headers
  - lists
  - more lists
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return true for complete pipe block without language', () => {
        const d2Code = `explanation: |
  Some plain text content
  Multiple lines
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should ignore braces inside pipe blocks', () => {
        const d2Code = `explanation: |md
  # Header
  Some text with { braces } and more { braces }
  { even at start of line }
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle JavaScript code in pipe blocks', () => {
        const d2Code = `code: |js
  function test() {
    const obj = { key: "value" };
    if (obj.key) {
      console.log("works");
    }
  }
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });
    });

    describe('Multiple pipe delimiter handling', () => {
      it('should handle double pipe blocks', () => {
        const d2Code = `my_code: ||ts
  declare function getSmallPet(): Fish | Bird;
||`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle triple pipe blocks', () => {
        const d2Code = `my_code: |||ts
  declare function getSmallPet(): Fish | Bird;
  const works = (a > 1) || (b < 2)
|||`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return false for incomplete double pipe block', () => {
        const d2Code = `my_code: ||ts
  declare function getSmallPet(): Fish | Bird;`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return false for incomplete triple pipe block', () => {
        const d2Code = `my_code: |||ts
  declare function getSmallPet(): Fish | Bird;
  const works = (a > 1) || (b < 2)`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should not close double pipe with single pipe', () => {
        const d2Code = `my_code: ||ts
  declare function getSmallPet(): Fish | Bird;
|`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should not close triple pipe with double pipe', () => {
        const d2Code = `my_code: |||ts
  declare function getSmallPet(): Fish | Bird;
||`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should handle quad pipe blocks', () => {
        const d2Code = `my_code: ||||js
  const regex = /|||/g;
  const text = "Some ||| content";
||||`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });
    });

    describe('Mixed syntax handling', () => {
      it('should handle braces and pipe blocks together', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  explanation: |md
    # This is a header
    With some { braces } inside
  |
  style.fill: "#E3F2FD"
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should return false when brace block incomplete but pipe complete', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  explanation: |md
    # This is a header
  |
  style.fill: "#E3F2FD"`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should return false when brace block complete but pipe incomplete', () => {
        const d2Code = `x: Node X {
  shape: rectangle
  style.fill: "#E3F2FD"
}
explanation: |md
  # This is a header`;
        expect(isD2CodeComplete(d2Code)).toBe(false);
      });

      it('should handle multiple pipe blocks with different delimiters', () => {
        const d2Code = `code1: |js
  console.log("single pipe");
|
code2: ||ts
  const x: string | number = "test";
||
code3: |||md
  # Header with || pipes
  Some content with | single pipes
|||`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle nested braces with pipe blocks', () => {
        const d2Code = `container: {
  inner: {
    code: |js
      function test() {
        return { nested: { object: true } };
      }
    |
    shape: rectangle
  }
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });
    });

    describe('Edge cases', () => {
      it('should handle pipe delimiter with extra whitespace', () => {
        const d2Code = `explanation: |md   
  # Header
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle braces on same line', () => {
        const d2Code = `x: { shape: rectangle }`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle empty blocks', () => {
        const d2Code = `x: {
}`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle empty pipe blocks', () => {
        const d2Code = `explanation: |
|`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });

      it('should handle comments with braces', () => {
        const d2Code = `# This is a comment with { braces }
x -> y`;
        expect(isD2CodeComplete(d2Code)).toBe(true);
      });
    });
  });

  describe('parseD2Code', () => {
    it('should return detailed parsing information', () => {
      const d2Code = `x: Node X {
  shape: rectangle`;
      
      const result = parseD2Code(d2Code);
      
      expect(result).toEqual({
        isComplete: false,
        braceCount: 1,
        inPipeBlock: false,
        pipeBlockDelimiter: '',
        totalLines: 2
      });
    });

    it('should return correct info for pipe block', () => {
      const d2Code = `explanation: ||md
  # Header
  Content`;
      
      const result = parseD2Code(d2Code);
      
      expect(result).toEqual({
        isComplete: false,
        braceCount: 0,
        inPipeBlock: true,
        pipeBlockDelimiter: '||',
        totalLines: 3
      });
    });

    it('should return correct info for complete code', () => {
      const d2Code = `x: {
  y -> z
}`;
      
      const result = parseD2Code(d2Code);
      
      expect(result).toEqual({
        isComplete: true,
        braceCount: 0,
        inPipeBlock: false,
        pipeBlockDelimiter: '',
        totalLines: 3
      });
    });
  });

  describe('extractTitleFromD2Code', () => {
    it('should extract title from markdown-formatted label', () => {
      const d2Code = `title: {
  label: |md
    # Payment Processing Architecture
    *High-level system overview*
  |
  near: top-center
  style.fill: "#F9FBE7"
}

x -> y`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('Payment Processing Architecture');
    });

    it('should extract title with multiple markdown headings', () => {
      const d2Code = `title: {
  label: |md
    # Main Title
    ## Subtitle
  |
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('Main Title');
    });

    it('should handle title without markdown formatting', () => {
      const d2Code = `title: {
  label: |
    Simple Title Text
    More content
  |
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('Simple Title Text');
    });

    it('should remove markdown emphasis characters', () => {
      const d2Code = `title: {
  label: |md
    # **Bold Title** with *emphasis*
  |
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('Bold Title with emphasis');
    });

    it('should handle title with double pipe delimiter', () => {
      const d2Code = `title: {
  label: ||md
    # System Architecture
  ||
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('System Architecture');
    });

    it('should return null for D2 code without title block', () => {
      const d2Code = `x -> y
z -> a`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBeNull();
    });

    it('should return null for empty D2 code', () => {
      const title = extractTitleFromD2Code('');
      expect(title).toBeNull();
    });

    it('should return null for title block without label', () => {
      const d2Code = `title: {
  near: top-center
  style.fill: "#F9FBE7"
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBeNull();
    });

    it('should handle title with extra whitespace', () => {
      const d2Code = `title: {
  label: |md
    
    # Title with Whitespace   
    
  |
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('Title with Whitespace');
    });

    it('should handle title with markdown links', () => {
      const d2Code = `title: {
  label: |md
    # [System](http://example.com) Architecture
  |
}`;
      
      const title = extractTitleFromD2Code(d2Code);
      expect(title).toBe('System Architecture');
    });

    it('should handle incomplete title block gracefully', () => {
      const d2Code = `title: {
  label: |md
    # Incomplete Title`;
      
      const title = extractTitleFromD2Code(d2Code);
      // Should still extract what's available
      expect(title).toBe('Incomplete Title');
    });
  });
});
