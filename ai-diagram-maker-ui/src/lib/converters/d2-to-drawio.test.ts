import { describe, it, expect } from 'vitest';
import { convertD2ToDrawio } from './d2-to-drawio';

describe('convertD2ToDrawio (class diagrams)', () => {
  it('renders D2 class shapes as HTML-compartment class boxes', () => {
    const d2Diagram: any = {
      shapes: [
        {
          id: 'title',
          type: 'text',
          label: '# Social Media Platform Class Diagram\n*Instagram-like application structure*',
          pos: { x: 0, y: -100 },
          width: 360,
          height: 40,
          fill: '#F9FBE7',
          stroke: '#666666',
          strokeWidth: 2,
        },
        {
          id: 'User',
          type: 'class',
          label: 'User',
          pos: { x: 70, y: 110 },
          width: 160,
          height: 250,
          fields: [
            { name: 'userId', type: 'string', visibility: 'public' },
          ],
          methods: [
            { name: 'login()', return: 'bool', visibility: 'public' },
          ],
        },
        {
          id: 'Post',
          type: 'class',
          label: 'Post',
          pos: { x: 340, y: 460 },
          width: 150,
          height: 210,
          fields: [
            { name: 'postId', type: 'string', visibility: 'public' },
          ],
          methods: [
            { name: 'create()', return: 'bool', visibility: 'public' },
          ],
        },
      ],
      connections: [
        {
          id: '(User -> Post)[0]',
          src: 'User',
          dst: 'Post',
          label: 'creates (1:many)',
          srcArrow: 'none',
          dstArrow: 'triangle',
          isCurve: true,
          borderRadius: 10,
          route: [
            { x: 0, y: 0 },
            { x: 200, y: 200 },
            { x: 300, y: 300 },
            { x: 0, y: 0 },
          ],
          stroke: '#000000',
          strokeWidth: 2,
        },
      ],
    };

    const xml = convertD2ToDrawio(d2Diagram);

    // Title should be text cell and formatted with <br><i>
    expect(xml).toContain('Social Media Platform Class Diagram');
    expect(xml).toContain('&lt;br&gt;&lt;i&gt;Instagram-like application structure&lt;/i&gt;');

    // Class boxes should be HTML-compartment style
    expect(xml).toContain('verticalAlign=top;align=left;overflow=fill');
    expect(xml).toContain('&lt;b style=&quot;color: white;&quot;&gt;User&lt;/b&gt;');
    expect(xml).toContain('+ userId: string');
    expect(xml).toContain('+ login(): bool');

    // Class diagram edges should use open arrow + orthogonal
    expect(xml).toContain('endArrow=open');
    expect(xml).toContain('edgeStyle=orthogonalEdgeStyle');
    expect(xml).toContain('creates (1:many)');
  });
});
