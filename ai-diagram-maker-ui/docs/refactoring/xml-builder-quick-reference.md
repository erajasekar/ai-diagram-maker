# XML Builder Quick Reference

A cheat sheet for using the new XML builders during migration.

## Import Statements

```typescript
// Core builders
import { MxCellVertex, MxCellEdge, MxGeometry } from '@/lib/converters/drawio/xml/xml-elements';

// Style builder
import { StyleBuilder, StylePresets } from '@/lib/converters/drawio/xml/style-builder';

// Convenience functions
import { buildVertexCell, buildEdgeCell } from '@/lib/converters/drawio/xml/xml-elements';
```

## Common Patterns

### 1. Simple Vertex

```typescript
// Before
return `<mxCell id="${id}" value="${label}" style="${style}" vertex="1" parent="1">
  <mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/>
</mxCell>`;

// After
return new MxCellVertex()
    .id(id)
    .value(label)
    .style(style)
    .withGeometry(x, y, w, h)
    .build();

// Or use convenience function
return buildVertexCell(id, label, style, x, y, w, h);
```

### 2. Simple Edge

```typescript
// Before
return `<mxCell id="${id}" value="${label}" style="${style}" edge="1" 
         parent="1" source="${src}" target="${tgt}">
  <mxGeometry relative="1" as="geometry"/>
</mxCell>`;

// After
return new MxCellEdge()
    .id(id)
    .value(label)
    .style(style)
    .source(src)
    .target(tgt)
    .withGeometry(new MxGeometry().relative())
    .build();

// Or use convenience function
return buildEdgeCell(id, label, style, src, tgt);
```

### 3. Edge with Waypoints

```typescript
// Before
const pointsXml = waypoints.map(p => 
    `<mxPoint x="${p.x}" y="${p.y}"/>`
).join('\n');
return `<mxGeometry relative="1" as="geometry">
  <Array as="points">${pointsXml}</Array>
</mxGeometry>`;

// After
const geometry = new MxGeometry()
    .relative()
    .waypoints(waypoints);
```

### 4. Edge with Source/Target Points

```typescript
// Before
return `<mxGeometry relative="1" as="geometry">
  <mxPoint x="${sx}" y="${sy}" as="sourcePoint"/>
  <mxPoint x="${tx}" y="${ty}" as="targetPoint"/>
</mxGeometry>`;

// After
const geometry = new MxGeometry()
    .relative()
    .sourcePoint(sx, sy)
    .targetPoint(tx, ty);
```

### 5. Complex Edge Geometry

```typescript
// Before
return `<mxGeometry relative="1" as="geometry">
  <Array as="points">
    <mxPoint x="100" y="200"/>
    <mxPoint x="150" y="250"/>
  </Array>
  <mxPoint x="50" y="100" as="sourcePoint"/>
  <mxPoint x="250" y="300" as="targetPoint"/>
</mxGeometry>`;

// After
const geometry = new MxGeometry()
    .relative()
    .sourcePoint(50, 100)
    .waypoint(100, 200)
    .waypoint(150, 250)
    .targetPoint(250, 300);
```

## Style Building

### Basic Style

```typescript
// Before
const style = `rounded=1;fillColor=#dae8fc;strokeColor=#6c8ebf;strokeWidth=2;`;

// After
const style = new StyleBuilder()
    .rounded(true)
    .fillColor('#dae8fc')
    .strokeColor('#6c8ebf')
    .strokeWidth(2)
    .build();
```

### Using Presets

```typescript
// Orthogonal edge
const style = StylePresets.orthogonalEdge()
    .strokeWidth(2)
    .startArrow('classic')
    .endArrow('classic')
    .build();

// Curved edge
const style = StylePresets.curvedEdge()
    .strokeWidth(2)
    .endArrow('classic')
    .build();

// Rounded rectangle
const style = StylePresets.roundedRectangle()
    .fillColor('#dae8fc')
    .strokeColor('#6c8ebf')
    .build();
```

### Merging Styles

```typescript
// Start with base style and add more
const style = StyleBuilder
    .from('rounded=1;fillColor=#dae8fc;')
    .strokeWidth(3)
    .strokeColor('#000000')
    .build();
```

### Common Style Properties

```typescript
const style = new StyleBuilder()
    // Shapes
    .rounded(true)
    .shape('ellipse')
    .aspectFixed(true)
    
    // Colors
    .fillColor('#dae8fc')
    .strokeColor('#6c8ebf')
    .fontColor('#000000')
    
    // Stroke
    .strokeWidth(2)
    .dashed('5 5')
    
    // Text
    .fontSize(12)
    .fontStyle(1) // 1=bold, 2=italic, 4=underline
    .align('center')
    .verticalAlign('middle')
    .whiteSpace('wrap')
    
    // Spacing
    .spacingLeft(10)
    .spacingTop(10)
    
    // Arrows (for edges)
    .startArrow('classic')
    .endArrow('open')
    .startFill('1')
    .endFill('0')
    
    // Connection points (for edges)
    .exitX(1)
    .exitY(0.5)
    .entryX(0)
    .entryY(0.5)
    
    // Edge styles
    .edgeStyle('orthogonalEdgeStyle')
    .curved(true)
    .orthogonalLoop(true)
    .jettySize('auto' as any)
    
    .build();
```

## Common Conversions

### String Concatenation → Fluent API

```typescript
// Before
let style = baseStyle;
style += `exitX=1;exitY=0.5;`;
style += `entryX=0;entryY=0.5;`;

// After
const style = StyleBuilder.from(baseStyle)
    .exitX(1).exitY(0.5)
    .entryX(0).entryY(0.5)
    .build();
```

### Conditional Styles

```typescript
// Before
let style = baseStyle;
if (condition) {
    style += 'rounded=1;';
}

// After
const builder = StyleBuilder.from(baseStyle);
if (condition) {
    builder.rounded(true);
}
const style = builder.build();
```

### Dynamic Properties

```typescript
// Before
const exitY = index === 2 ? 0.75 : 0.25;
const style = `exitX=1;exitY=${exitY};entryX=0;entryY=${exitY};`;

// After
const exitY = index === 2 ? 0.75 : 0.25;
const style = new StyleBuilder()
    .exitX(1)
    .exitY(exitY)
    .entryX(0)
    .entryY(exitY)
    .build();
```

## Working with D2 Styles

### Applying Custom D2 Styles

```typescript
// Helper function
function applyD2Styles(builder: StyleBuilder, d2Style?: D2Style): StyleBuilder {
    if (!d2Style) return builder;
    
    if (d2Style.fill) builder.fillColor(d2Style.fill);
    if (d2Style.stroke) builder.strokeColor(d2Style.stroke);
    if (d2Style.strokeWidth !== undefined) builder.strokeWidth(d2Style.strokeWidth);
    if (d2Style.fontSize !== undefined) builder.fontSize(d2Style.fontSize);
    if (d2Style.opacity !== undefined) {
        builder.set('opacity', Math.round(d2Style.opacity * 100));
    }
    if (d2Style['stroke-dash'] !== undefined) {
        const dashValue = d2Style['stroke-dash'];
        builder.dashed(`${dashValue} ${dashValue}`);
    }
    
    return builder;
}

// Usage
const style = StylePresets.orthogonalEdge();
applyD2Styles(style, edge.style);
const finalStyle = style.build();
```

## Migration Patterns

### Pattern 1: Replace buildMxCellXml

```typescript
// Before
protected buildMxCellXml(style: string, geometryContent: string): string {
    const { cellId, sourceCellId, targetCellId } = this.context;
    const label = this.getLabel();
    return `<mxCell id="${cellId}" value="${label}" style="${style}" 
             edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
      ${geometryContent}
    </mxCell>`;
}

// After
protected buildMxCellXml(style: string, geometry: MxGeometry): string {
    const { cellId, sourceCellId, targetCellId } = this.context;
    const label = this.getLabel();
    
    return new MxCellEdge()
        .id(cellId)
        .value(label)
        .style(style)
        .source(sourceCellId)
        .target(targetCellId)
        .withGeometry(geometry)
        .build();
}
```

### Pattern 2: Replace Geometry Building

```typescript
// Before
private buildGeometry(): string {
    if (condition) {
        return `<mxGeometry relative="1" as="geometry">
          <Array as="points">
            <mxPoint x="350" y="400"/>
          </Array>
        </mxGeometry>`;
    }
    return '<mxGeometry relative="1" as="geometry"/>';
}

// After  
private buildGeometry(): MxGeometry {
    const geometry = new MxGeometry().relative();
    
    if (condition) {
        geometry.waypoint(350, 400);
    }
    
    return geometry;
}
```

### Pattern 3: Replace Style Building

```typescript
// Before
private buildStyle(): string {
    const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;` +
        `strokeWidth=${width};startArrow=${arrow};`;
    return generateDrawioStyle(baseStyle, this.context.edge.style);
}

// After
private buildStyle(): string {
    const builder = StylePresets.orthogonalEdge()
        .rounded(false)
        .strokeWidth(width)
        .startArrow(arrow);
    
    return applyD2Styles(builder, this.context.edge.style).build();
}
```

## Testing Snippets

### Test Geometry Output

```typescript
it('should build geometry with waypoints', () => {
    const geometry = new MxGeometry()
        .relative()
        .waypoint(100, 200)
        .waypoint(150, 250);
    
    const result = geometry.build();
    
    expect(result).toContain('relative="1"');
    expect(result).toContain('<mxPoint x="100" y="200"/>');
    expect(result).toContain('<mxPoint x="150" y="250"/>');
});
```

### Test Style Output

```typescript
it('should build orthogonal edge style', () => {
    const style = StylePresets.orthogonalEdge()
        .strokeWidth(2)
        .startArrow('classic')
        .build();
    
    expect(style).toContain('edgeStyle=orthogonalEdgeStyle');
    expect(style).toContain('strokeWidth=2');
    expect(style).toContain('startArrow=classic');
});
```

### Compare Old vs New Output

```typescript
it('should produce same output', () => {
    const oldOutput = createEdgeCellOld(params);
    const newOutput = createEdgeCellNew(params);
    
    // Normalize whitespace for comparison
    const normalize = (xml: string) => xml.replace(/\s+/g, ' ').trim();
    
    expect(normalize(newOutput)).toBe(normalize(oldOutput));
});
```

## Troubleshooting

### Issue: XML doesn't match old format

**Solution**: Check indentation level in constructors
```typescript
new MxCellVertex(2) // 2 levels of indentation (default)
new MxGeometry(3)   // 3 levels for nested elements
```

### Issue: Missing trailing semicolon in style

**Solution**: `.build()` automatically adds it
```typescript
builder.build(); // Returns: "prop=value;" ✅
```

### Issue: Need custom XML element

**Solution**: Use `.child()` method
```typescript
element.child('<customElement attr="value"/>');
```

### Issue: Conditional properties

**Solution**: Build conditionally before `.build()`
```typescript
const builder = new StyleBuilder().fillColor('#fff');

if (condition) {
    builder.strokeColor('#000');
}

const style = builder.build();
```

## Cheat Sheet

| Task | Old | New |
|------|-----|-----|
| Simple vertex | Template string | `new MxCellVertex()` or `buildVertexCell()` |
| Simple edge | Template string | `new MxCellEdge()` or `buildEdgeCell()` |
| Add waypoint | `<mxPoint x="${x}" y="${y}"/>` | `geometry.waypoint(x, y)` |
| Set style prop | `style += 'prop=val;'` | `builder.set('prop', val)` |
| Orthogonal edge | Long string | `StylePresets.orthogonalEdge()` |
| Curved edge | Long string | `StylePresets.curvedEdge()` |
| Merge styles | String concat | `builder.merge(styleString)` |
| Test output | String matching | Individual component tests |

---

**Need more examples?** Check:
- `refactored-edge-cell-builder.ts` - Complete refactored implementation
- `xml-builder-refactoring-example.md` - Before/after comparisons
- Unit tests - Comprehensive usage examples
