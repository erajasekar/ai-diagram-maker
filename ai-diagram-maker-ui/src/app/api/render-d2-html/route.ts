import { NextRequest, NextResponse } from 'next/server';
import { remark } from 'remark';
import remarkRehype from 'remark-rehype';
import rehypeD2 from '@vahor/rehype-d2';
import rehypeStringify from 'rehype-stringify';

export async function POST(request: NextRequest) {
  try {
    const { d2Code } = await request.json();

    console.log('====================');
    console.log('d2Code', d2Code);
    console.log('====================');

    if (!d2Code || typeof d2Code !== 'string') {
      return NextResponse.json(
        { error: 'D2 code is required and must be a string' },
        { status: 400 }
      );
    }

    // Wrap D2 code in markdown code block
    const markdownContent = `\`\`\`d2\n${d2Code}\n\`\`\``;

    // Process markdown with remark -> rehype -> rehype-d2
    const processor = remark()
      .use(remarkRehype)
      .use(rehypeD2, {
        strategy: 'inline-svg',
        defaultMetadata: {
          default: {
            layout: 'elk',
            sketch: false,
            pad: 20
          }
        }
      })
      .use(rehypeStringify);

    const result = await processor.process(markdownContent);
    const htmlContent = String(result);

    console.log('====================');
    console.log('htmlContent', htmlContent);
    console.log('====================');

    // Extract SVG from the HTML content (remove <pre> wrapper)
    const svgMatch = htmlContent.match(/<svg[^>]*>[\s\S]*?<\/svg>/);
    const svgContent = svgMatch ? svgMatch[0] : htmlContent;

    return NextResponse.json({
      success: true,
      html: svgContent
    });

  } catch (error) {
    console.error('Error rendering D2 with rehype-d2:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}
