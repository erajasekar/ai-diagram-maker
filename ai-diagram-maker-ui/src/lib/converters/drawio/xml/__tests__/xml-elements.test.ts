/**
 * Unit tests for XML element builders
 * Demonstrates how the new approach improves testability
 */

import { describe, it, expect } from 'vitest';
import { MxCellVertex, MxCellEdge, MxGeometry, buildVertexCell, buildEdgeCell } from '../xml-elements';

describe('MxGeometry', () => {
    describe('absolute geometry', () => {
        it('should build absolute geometry for vertices', () => {
            const geometry = new MxGeometry().absolute(100, 200, 80, 60);

            const result = geometry.build();

            expect(result).toContain('x="100"');
            expect(result).toContain('y="200"');
            expect(result).toContain('width="80"');
            expect(result).toContain('height="60"');
            expect(result).toContain('as="geometry"');
        });
    });

    describe('relative geometry', () => {
        it('should build relative geometry for edges', () => {
            const geometry = new MxGeometry().relative();

            const result = geometry.build();

            expect(result).toContain('relative="1"');
            expect(result).toContain('as="geometry"');
        });
    });

    describe('waypoints', () => {
        it('should add waypoints to geometry', () => {
            const geometry = new MxGeometry()
                .relative()
                .waypoint(100, 200)
                .waypoint(150, 250);

            const result = geometry.build();

            expect(result).toContain('<Array as="points">');
            expect(result).toContain('<mxPoint x="100" y="200"/>');
            expect(result).toContain('<mxPoint x="150" y="250"/>');
        });

        it('should add multiple waypoints at once', () => {
            const points = [
                { x: 100, y: 200 },
                { x: 150, y: 250 },
                { x: 200, y: 300 },
            ];

            const geometry = new MxGeometry().relative().waypoints(points);

            const result = geometry.build();

            expect(result).toContain('<Array as="points">');
            expect(result).toContain('<mxPoint x="100" y="200"/>');
            expect(result).toContain('<mxPoint x="150" y="250"/>');
            expect(result).toContain('<mxPoint x="200" y="300"/>');
        });
    });

    describe('source and target points', () => {
        it('should add source and target points', () => {
            const geometry = new MxGeometry()
                .relative()
                .sourcePoint(50, 100)
                .targetPoint(250, 300);

            const result = geometry.build();

            expect(result).toContain('x="50" y="100" as="sourcePoint"');
            expect(result).toContain('x="250" y="300" as="targetPoint"');
        });

        it('should handle waypoints with source and target points', () => {
            const geometry = new MxGeometry()
                .relative()
                .sourcePoint(50, 100)
                .waypoint(150, 200)
                .targetPoint(250, 300);

            const result = geometry.build();

            expect(result).toContain('<Array as="points">');
            expect(result).toContain('<mxPoint x="150" y="200"/>');
            expect(result).toContain('x="50" y="100" as="sourcePoint"');
            expect(result).toContain('x="250" y="300" as="targetPoint"');
        });
    });
});

describe('MxCellVertex', () => {
    it('should build basic vertex cell', () => {
        const vertex = new MxCellVertex()
            .id('vertex-1')
            .value('Test Label')
            .style('rounded=1;fillColor=#dae8fc;')
            .withGeometry(100, 200, 80, 60);

        const result = vertex.build();

        expect(result).toContain('id="vertex-1"');
        expect(result).toContain('value="Test Label"');
        expect(result).toContain('style="rounded=1;fillColor=#dae8fc;"');
        expect(result).toContain('vertex="1"');
        expect(result).toContain('parent="1"');
        expect(result).toContain('x="100"');
        expect(result).toContain('y="200"');
        expect(result).toContain('width="80"');
        expect(result).toContain('height="60"');
    });

    it('should escape XML in value', () => {
        const vertex = new MxCellVertex()
            .id('vertex-1')
            .value('<script>alert("xss")</script>')
            .style('rounded=1;')
            .withGeometry(0, 0, 100, 50);

        const result = vertex.build();

        expect(result).not.toContain('<script>');
        expect(result).toContain('&lt;script&gt;');
        expect(result).toContain('&lt;/script&gt;');
    });

    it('should support custom parent', () => {
        const vertex = new MxCellVertex()
            .id('child-1')
            .value('Child')
            .style('rounded=1;')
            .parent('parent-1')
            .withGeometry(10, 20, 50, 30);

        const result = vertex.build();

        expect(result).toContain('parent="parent-1"');
    });
});

describe('MxCellEdge', () => {
    it('should build basic edge cell', () => {
        const edge = new MxCellEdge()
            .id('edge-1')
            .value('Connection')
            .style('startArrow=classic;endArrow=classic;')
            .source('vertex-1')
            .target('vertex-2')
            .withGeometry(new MxGeometry().relative());

        const result = edge.build();

        expect(result).toContain('id="edge-1"');
        expect(result).toContain('value="Connection"');
        expect(result).toContain('style="startArrow=classic;endArrow=classic;"');
        expect(result).toContain('edge="1"');
        expect(result).toContain('source="vertex-1"');
        expect(result).toContain('target="vertex-2"');
        expect(result).toContain('relative="1"');
    });

    it('should build edge with waypoints', () => {
        const geometry = new MxGeometry()
            .relative()
            .sourcePoint(50, 100)
            .waypoint(150, 200)
            .waypoint(250, 200)
            .targetPoint(350, 100);

        const edge = new MxCellEdge()
            .id('edge-1')
            .value('')
            .style('edgeStyle=orthogonalEdgeStyle;')
            .source('v1')
            .target('v2')
            .withGeometry(geometry);

        const result = edge.build();

        expect(result).toContain('<Array as="points">');
        expect(result).toContain('<mxPoint x="150" y="200"/>');
        expect(result).toContain('<mxPoint x="250" y="200"/>');
        expect(result).toContain('as="sourcePoint"');
        expect(result).toContain('as="targetPoint"');
    });
});

describe('Convenience builders', () => {
    it('buildVertexCell should create simple vertex', () => {
        const result = buildVertexCell(
            'v1',
            'Test',
            'rounded=1;',
            100,
            200,
            80,
            60
        );

        expect(result).toContain('id="v1"');
        expect(result).toContain('value="Test"');
        expect(result).toContain('x="100"');
        expect(result).toContain('y="200"');
    });

    it('buildEdgeCell should create simple edge', () => {
        const result = buildEdgeCell(
            'e1',
            'Label',
            'endArrow=classic;',
            'v1',
            'v2'
        );

        expect(result).toContain('id="e1"');
        expect(result).toContain('value="Label"');
        expect(result).toContain('source="v1"');
        expect(result).toContain('target="v2"');
        expect(result).toContain('relative="1"');
    });

    it('buildEdgeCell should accept custom geometry', () => {
        const geometry = new MxGeometry()
            .relative()
            .waypoint(100, 200);

        const result = buildEdgeCell(
            'e1',
            '',
            'edgeStyle=orthogonalEdgeStyle;',
            'v1',
            'v2',
            geometry
        );

        expect(result).toContain('<mxPoint x="100" y="200"/>');
    });
});
