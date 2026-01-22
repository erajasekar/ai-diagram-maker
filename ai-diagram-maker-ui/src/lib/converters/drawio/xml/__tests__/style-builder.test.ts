/**
 * Unit tests for StyleBuilder
 * Demonstrates type-safe style building and easy testing
 */

import { describe, it, expect } from 'vitest';
import { StyleBuilder, StylePresets } from '../style-builder';

describe('StyleBuilder', () => {
    describe('basic properties', () => {
        it('should build simple style string', () => {
            const style = new StyleBuilder()
                .rounded(true)
                .fillColor('#dae8fc')
                .strokeColor('#6c8ebf')
                .build();

            expect(style).toBe('rounded=1;fillColor=#dae8fc;strokeColor=#6c8ebf;');
        });

        it('should handle boolean properties', () => {
            const style = new StyleBuilder()
                .rounded(false)
                .html(true)
                .build();

            expect(style).toBe('rounded=0;html=1;');
        });

        it('should handle numeric properties', () => {
            const style = new StyleBuilder()
                .strokeWidth(2)
                .fontSize(14)
                .fontStyle(1)
                .build();

            expect(style).toBe('strokeWidth=2;fontSize=14;fontStyle=1;');
        });
    });

    describe('edge styles', () => {
        it('should build orthogonal edge style', () => {
            const style = new StyleBuilder()
                .orthogonal()
                .rounded(false)
                .orthogonalLoop(true)
                .jettySize('auto' as any)
                .build();

            expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
            expect(style).toContain('rounded=0');
            expect(style).toContain('orthogonalLoop=1');
            expect(style).toContain('jettySize=auto');
        });

        it('should build curved edge style', () => {
            const style = new StyleBuilder()
                .curved(true)
                .build();

            expect(style).toContain('curved=1');
            expect(style).toContain('rounded=1');
        });
    });

    describe('arrows', () => {
        it('should set arrow types and fills', () => {
            const style = new StyleBuilder()
                .startArrow('classic')
                .endArrow('open')
                .startFill('1')
                .endFill('0')
                .build();

            expect(style).toBe('startArrow=classic;endArrow=open;startFill=1;endFill=0;');
        });
    });

    describe('connection points', () => {
        it('should set exit and entry points', () => {
            const style = new StyleBuilder()
                .exitX(1)
                .exitY(0.5)
                .exitDx(0)
                .exitDy(0)
                .entryX(0)
                .entryY(0.5)
                .entryDx(0)
                .entryDy(0)
                .build();

            expect(style).toContain('exitX=1');
            expect(style).toContain('exitY=0.5');
            expect(style).toContain('entryX=0');
            expect(style).toContain('entryY=0.5');
        });
    });

    describe('text alignment', () => {
        it('should set text alignment', () => {
            const style = new StyleBuilder()
                .align('center')
                .verticalAlign('middle')
                .whiteSpace('wrap')
                .build();

            expect(style).toBe('align=center;verticalAlign=middle;whiteSpace=wrap;');
        });

        it('should set spacing', () => {
            const style = new StyleBuilder()
                .spacingLeft(10)
                .spacingTop(5)
                .spacingRight(10)
                .spacingBottom(5)
                .build();

            expect(style).toContain('spacingLeft=10');
            expect(style).toContain('spacingTop=5');
            expect(style).toContain('spacingRight=10');
            expect(style).toContain('spacingBottom=5');
        });
    });

    describe('dashed lines', () => {
        it('should create dashed line', () => {
            const style = new StyleBuilder()
                .dashed()
                .build();

            expect(style).toContain('dashed=1');
        });

        it('should create dashed line with pattern', () => {
            const style = new StyleBuilder()
                .dashed('5 5')
                .build();

            expect(style).toContain('dashed=1');
            expect(style).toContain('dashPattern=5 5');
        });
    });

    describe('custom properties', () => {
        it('should set custom property', () => {
            const style = new StyleBuilder()
                .set('customProp', 'value')
                .build();

            expect(style).toBe('customProp=value;');
        });

        it('should set multiple properties from object', () => {
            const style = new StyleBuilder()
                .setProperties({
                    fillColor: '#ffffff',
                    strokeWidth: 3,
                    custom: 'test',
                })
                .build();

            expect(style).toContain('fillColor=#ffffff');
            expect(style).toContain('strokeWidth=3');
            expect(style).toContain('custom=test');
        });

        it('should ignore undefined values in setProperties', () => {
            const style = new StyleBuilder()
                .setProperties({
                    fillColor: '#ffffff',
                    strokeWidth: undefined,
                })
                .build();

            expect(style).toContain('fillColor=#ffffff');
            expect(style).not.toContain('strokeWidth');
        });
    });

    describe('merge', () => {
        it('should merge with existing style string', () => {
            const style = new StyleBuilder()
                .merge('rounded=1;fillColor=#dae8fc;')
                .strokeWidth(2)
                .build();

            expect(style).toContain('rounded=1');
            expect(style).toContain('fillColor=#dae8fc');
            expect(style).toContain('strokeWidth=2');
        });

        it('should override merged properties', () => {
            const style = new StyleBuilder()
                .merge('rounded=0;fillColor=#000000;')
                .fillColor('#ffffff') // Override
                .build();

            expect(style).toContain('rounded=0');
            expect(style).toContain('fillColor=#ffffff');
            expect(style).not.toContain('fillColor=#000000');
        });
    });

    describe('from static method', () => {
        it('should create builder from style string', () => {
            const style = StyleBuilder
                .from('rounded=1;fillColor=#dae8fc;strokeWidth=2;')
                .strokeColor('#6c8ebf')
                .build();

            expect(style).toContain('rounded=1');
            expect(style).toContain('fillColor=#dae8fc');
            expect(style).toContain('strokeWidth=2');
            expect(style).toContain('strokeColor=#6c8ebf');
        });
    });

    describe('fluent API', () => {
        it('should chain multiple operations', () => {
            const style = new StyleBuilder()
                .orthogonal()
                .rounded(false)
                .strokeWidth(2)
                .fillColor('#dae8fc')
                .strokeColor('#6c8ebf')
                .fontSize(12)
                .align('center')
                .verticalAlign('middle')
                .build();

            expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
            expect(style).toContain('rounded=0');
            expect(style).toContain('strokeWidth=2');
            expect(style).toContain('fillColor=#dae8fc');
            expect(style).toContain('strokeColor=#6c8ebf');
            expect(style).toContain('fontSize=12');
            expect(style).toContain('align=center');
            expect(style).toContain('verticalAlign=middle');
        });
    });
});

describe('StylePresets', () => {
    describe('orthogonalEdge', () => {
        it('should create orthogonal edge style', () => {
            const style = StylePresets.orthogonalEdge().build();

            expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
            expect(style).toContain('rounded=0');
            expect(style).toContain('orthogonalLoop=1');
            expect(style).toContain('html=1');
        });

        it('should allow customization', () => {
            const style = StylePresets.orthogonalEdge()
                .strokeWidth(3)
                .strokeColor('#ff0000')
                .build();

            expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
            expect(style).toContain('strokeWidth=3');
            expect(style).toContain('strokeColor=#ff0000');
        });
    });

    describe('curvedEdge', () => {
        it('should create curved edge style', () => {
            const style = StylePresets.curvedEdge().build();

            expect(style).toContain('edgeStyle=none');
            expect(style).toContain('curved=1');
            expect(style).toContain('rounded=1');
            expect(style).toContain('html=1');
        });
    });

    describe('vertex', () => {
        it('should create basic vertex style', () => {
            const style = StylePresets.vertex().build();

            expect(style).toContain('html=1');
            expect(style).toContain('whiteSpace=wrap');
        });
    });

    describe('roundedRectangle', () => {
        it('should create rounded rectangle style', () => {
            const style = StylePresets.roundedRectangle().build();

            expect(style).toContain('html=1');
            expect(style).toContain('whiteSpace=wrap');
            expect(style).toContain('rounded=1');
        });
    });

    describe('textBox', () => {
        it('should create text box style', () => {
            const style = StylePresets.textBox().build();

            expect(style).toContain('html=1');
            expect(style).toContain('whiteSpace=wrap');
            expect(style).toContain('align=left');
            expect(style).toContain('verticalAlign=top');
            expect(style).toContain('spacingLeft=10');
            expect(style).toContain('spacingTop=10');
        });
    });
});

describe('Real-world examples', () => {
    it('should build ERD edge style', () => {
        const style = StylePresets.orthogonalEdge()
            .rounded(false)
            .strokeWidth(2)
            .startArrow('classic')
            .endArrow('classic')
            .startFill('1')
            .endFill('1')
            .fontSize(11)
            .fontStyle(0)
            .exitX(1)
            .exitY(0.25)
            .exitDx(0)
            .exitDy(0)
            .entryX(0)
            .entryY(0.25)
            .entryDx(0)
            .entryDy(0)
            .build();

        expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
        expect(style).toContain('startArrow=classic');
        expect(style).toContain('endArrow=classic');
        expect(style).toContain('exitX=1');
        expect(style).toContain('entryX=0');
    });

    it('should build class diagram edge style', () => {
        const style = StylePresets.orthogonalEdge()
            .startArrow('open')
            .startFill('0')
            .endArrow('open')
            .endFill('0')
            .strokeWidth(2)
            .fontSize(11)
            .labelBackgroundColor('none')
            .build();

        expect(style).toContain('startArrow=open');
        expect(style).toContain('endArrow=open');
        expect(style).toContain('startFill=0');
        expect(style).toContain('endFill=0');
        expect(style).toContain('labelBackgroundColor=none');
    });

    it('should build flowchart curved edge', () => {
        const style = StylePresets.curvedEdge()
            .startArrow('none')
            .endArrow('classic')
            .startFill('0')
            .endFill('1')
            .strokeWidth(2)
            .labelBackgroundColor('none')
            .build();

        expect(style).toContain('curved=1');
        expect(style).toContain('endArrow=classic');
        expect(style).toContain('labelBackgroundColor=none');
    });
});
