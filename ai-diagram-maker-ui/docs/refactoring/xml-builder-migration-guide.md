# XML Builder Migration Guide

This guide provides a step-by-step approach to migrate from hardcoded XML strings to the new XML builder pattern.

## Overview

The migration can be done **incrementally** without breaking existing functionality. Each phase is independent and can be completed separately.

## Benefits Summary

| Aspect | Before | After | Improvement |
|--------|--------|-------|-------------|
| **Readability** | ⭐⭐ | ⭐⭐⭐⭐⭐ | Huge |
| **Maintainability** | ⭐⭐ | ⭐⭐⭐⭐⭐ | Huge |
| **Testability** | ⭐⭐ | ⭐⭐⭐⭐⭐ | Huge |
| **Type Safety** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Better |
| **Performance** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Same |
| **Bundle Size** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | +5KB |

## Migration Phases

### Phase 1: Add New Builder Utilities ✅

**Status**: Complete

**Files Added**:
- `src/lib/converters/drawio/xml/xml-elements.ts`
- `src/lib/converters/drawio/xml/style-builder.ts`
- `src/lib/converters/drawio/xml/__tests__/xml-elements.test.ts`
- `src/lib/converters/drawio/xml/__tests__/style-builder.test.ts`

**Action**: No code changes needed. New utilities are ready to use.

---

### Phase 2: Migrate Simple Vertex Cells

**Complexity**: Low  
**Time Estimate**: 1-2 hours  
**Risk**: Low

#### Files to Update:
1. `src/lib/converters/drawio/cells/vertex-cell-builder.ts`

#### Before:
```typescript
export function buildVertexXml(
    cellId: string,
    label: string,
    style: string,
    dimensions: CellDimensions
): string {
    return `        <mxCell id="${cellId}" value="${label}" style="${style}" vertex="1" parent="1">
          <mxGeometry x="${dimensions.x}" y="${dimensions.y}" width="${dimensions.width}" height="${dimensions.height}" as="geometry"/>
        </mxCell>`;
}
```

#### After:
```typescript
import { buildVertexCell } from '../xml/xml-elements';

export function buildVertexXml(
    cellId: string,
    label: string,
    style: string,
    dimensions: CellDimensions
): string {
    return buildVertexCell(
        cellId,
        label,
        style,
        dimensions.x,
        dimensions.y,
        dimensions.width,
        dimensions.height
    );
}
```

#### Testing:
```bash
# Run existing tests to ensure output matches
npm test -- vertex-cell-builder

# Manually test a diagram export and compare XML
```

---

### Phase 3: Migrate Edge Geometry Building

**Complexity**: Medium  
**Time Estimate**: 3-4 hours  
**Risk**: Medium

#### Files to Update:
1. `src/lib/converters/drawio/cells/edge-cell-builder.ts`

#### Step 3.1: Update ERD Edge Geometry

**Before**:
```typescript
private buildGeometry(): string {
    const { edgeIndex, totalEdges } = this.context;

    if (edgeIndex === 2 && totalEdges >= 3) {
        return `<mxGeometry relative="1" as="geometry">
            <Array as="points">
              <mxPoint x="350" y="400"/>
              <mxPoint x="850" y="400"/>
            </Array>
          </mxGeometry>`;
    }

    return '<mxGeometry relative="1" as="geometry"/>';
}
```

**After**:
```typescript
import { MxGeometry } from '../xml/xml-elements';

private buildGeometry(): MxGeometry {
    const { edgeIndex, totalEdges } = this.context;
    const geometry = new MxGeometry().relative();

    if (edgeIndex === 2 && totalEdges >= 3) {
        geometry
            .waypoint(350, 400)
            .waypoint(850, 400);
    }

    return geometry;
}
```

#### Step 3.2: Update buildMxCellXml to Accept MxGeometry

**Before**:
```typescript
protected buildMxCellXml(style: string, geometryContent: string): string {
    const { cellId, sourceCellId, targetCellId } = this.context;
    const label = this.getLabel();

    return `        <mxCell id="${cellId}" value="${label}" style="${style}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
        </mxCell>`;
}
```

**After**:
```typescript
import { MxCellEdge, MxGeometry } from '../xml/xml-elements';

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

#### Step 3.3: Update All Edge Builders

Apply the same pattern to:
- `ClassDiagramEdgeBuilder.buildGeometry()`
- `FlowchartEdgeBuilder.buildGeometry()`

#### Testing:
```bash
# Test all diagram types
npm test -- edge-cell-builder

# Export sample diagrams and verify:
# - ERD diagrams
# - Class diagrams
# - Flowcharts with curved edges
# - Flowcharts with waypoints
```

---

### Phase 4: Migrate Style Building

**Complexity**: Medium-High  
**Time Estimate**: 4-6 hours  
**Risk**: Medium

#### Files to Update:
1. `src/lib/converters/drawio/cells/edge-cell-builder.ts`
2. `src/lib/converters/drawio/cells/vertex-cell-builder.ts`

#### Step 4.1: Migrate ERD Edge Styles

**Before**:
```typescript
private buildStyle(arrows: ArrowConfiguration): string {
    const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};fontSize=${EDGE_STYLE_CONSTANTS.fontSize};fontStyle=${EDGE_STYLE_CONSTANTS.fontStyle};`;

    const finalStyle = generateDrawioStyle(baseStyle, this.context.edge.style);
    const exitEntry = this.getExitEntryStyle();

    return finalStyle + exitEntry;
}

private getExitEntryStyle(): string {
    const { edgeIndex } = this.context;
    const exitY = edgeIndex === 2 ? 0.75 : 0.25;
    const entryY = edgeIndex === 2 ? 0.75 : 0.25;

    return `exitX=1;exitY=${exitY};exitDx=0;exitDy=0;entryX=0;entryY=${entryY};entryDx=0;entryDy=0;`;
}
```

**After**:
```typescript
import { StyleBuilder, StylePresets } from '../xml/style-builder';

private buildStyle(arrows: ArrowConfiguration): string {
    const { edgeIndex } = this.context;
    const exitY = edgeIndex === 2 ? 0.75 : 0.25;
    const entryY = edgeIndex === 2 ? 0.75 : 0.25;

    const styleBuilder = StylePresets.orthogonalEdge()
        .rounded(false)
        .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
        .startArrow(arrows.startArrowType)
        .endArrow(arrows.endArrowType)
        .startFill(arrows.startFill)
        .endFill(arrows.endFill)
        .fontSize(EDGE_STYLE_CONSTANTS.fontSize)
        .fontStyle(EDGE_STYLE_CONSTANTS.fontStyle)
        .exitX(1)
        .exitY(exitY)
        .exitDx(0)
        .exitDy(0)
        .entryX(0)
        .entryY(entryY)
        .entryDx(0)
        .entryDy(0);

    return this.applyCustomStyles(styleBuilder).build();
}

// New helper method
protected applyCustomStyles(builder: StyleBuilder): StyleBuilder {
    const d2Style = this.context.edge.style;
    if (!d2Style) return builder;

    if (d2Style.fill) builder.fillColor(d2Style.fill);
    if (d2Style.stroke) builder.strokeColor(d2Style.stroke);
    if (d2Style.strokeWidth !== undefined) builder.strokeWidth(d2Style.strokeWidth);
    if (d2Style.fontSize !== undefined) builder.fontSize(d2Style.fontSize);
    if (d2Style.opacity !== undefined) builder.set('opacity', Math.round(d2Style.opacity * 100));
    if (d2Style['stroke-dash'] !== undefined) {
        const dashValue = d2Style['stroke-dash'];
        builder.dashed(`${dashValue} ${dashValue}`);
    }

    return builder;
}
```

#### Step 4.2: Migrate Vertex Styles

Update `VertexStyleBuilder` class:

**Before**:
```typescript
build(): string {
    let style = generateDrawioStyle(this.baseStyle, this.node.style);

    if (this.shouldFixAspectRatio()) {
        style += STYLE_FRAGMENTS.aspectFixed;
    }

    if (this.isTopLabelContainer()) {
        style = this.applyContainerLabelStyle(style);
    }

    return style;
}
```

**After**:
```typescript
import { StyleBuilder } from '../xml/style-builder';

build(): string {
    const builder = StyleBuilder.from(this.baseStyle);

    // Apply D2 custom styles
    if (this.node.style?.fill) builder.fillColor(this.node.style.fill);
    if (this.node.style?.stroke) builder.strokeColor(this.node.style.stroke);
    if (this.node.style?.strokeWidth) builder.strokeWidth(this.node.style.strokeWidth);
    if (this.node.style?.fontSize) builder.fontSize(this.node.style.fontSize);

    if (this.shouldFixAspectRatio()) {
        builder.aspectFixed(true);
    }

    if (this.isTopLabelContainer()) {
        builder
            .align('center')
            .verticalAlign('top')
            .spacingTop(CONTAINER_CONSTANTS.labelTopSpacing);
    }

    return builder.build();
}
```

#### Testing:
```bash
# Test all style variations
npm test -- edge-cell-builder vertex-cell-builder

# Export and visually verify:
# - Edge arrow types
# - Edge colors and strokes
# - Vertex colors and fills
# - Container labels
```

---

### Phase 5: Migrate Special Diagram Types

**Complexity**: Medium  
**Time Estimate**: 3-4 hours  
**Risk**: Low

#### Files to Update:
1. `src/lib/converters/diagram-types/sequence-diagram/sequence-cell-builders.ts`
2. `src/lib/converters/diagram-types/erd-table-utils.ts`
3. `src/lib/converters/diagram-types/class-diagram-utils.ts`

#### Sequence Diagrams

**Before**:
```typescript
public build(participant: D2Node, x: number, y: number, cellId: string): string {
    const escapedLabel = escapeXml(participant.label || participant.id);
    const style = this.buildStyle(participant);

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${style}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`;
}
```

**After**:
```typescript
import { MxCellVertex } from '../../drawio/xml/xml-elements';

public build(participant: D2Node, x: number, y: number, cellId: string): string {
    const style = this.buildStyle(participant);

    return new MxCellVertex()
        .id(cellId)
        .value(participant.label || participant.id)
        .style(style)
        .withGeometry(x, y, participantWidth, participantHeight)
        .build();
}
```

Apply similar changes to:
- `TitleCellBuilder`
- `LifelineCellBuilder`
- `MessageCellBuilder`

#### ERD Tables

Update `ParentTableCellBuilder` and `FieldTableCellBuilder` to use `MxCellVertex`.

#### Testing:
```bash
# Test special diagram types
npm test -- sequence-diagram erd-table class-diagram

# Export and verify:
# - Sequence diagrams
# - ERD tables
# - Class diagrams
```

---

### Phase 6: Cleanup and Optimization

**Complexity**: Low  
**Time Estimate**: 1-2 hours  
**Risk**: Low

#### Actions:

1. **Remove deprecated functions** from `drawio-constants.ts`:
   - `buildVertexCellXml`
   - `buildEdgeCellXml`
   - `buildGeometryXml`

2. **Update exports**:
   ```typescript
   // Remove from drawio-constants.ts
   // export { buildVertexCellXml, buildEdgeCellXml };
   
   // Add to index file
   export * from './xml/xml-elements';
   export * from './xml/style-builder';
   ```

3. **Run full test suite**:
   ```bash
   npm test
   ```

4. **Update documentation**:
   - Add JSDoc examples using new builders
   - Update README with migration notes

---

## Rollback Strategy

If any phase causes issues:

1. **Revert the specific file**:
   ```bash
   git checkout HEAD -- path/to/file.ts
   ```

2. **Keep new builder utilities** - they don't affect existing code

3. **Continue with other phases** - each phase is independent

---

## Testing Checklist

After each phase, verify:

- [ ] All unit tests pass
- [ ] All diagram types export correctly
- [ ] XML structure matches previous output (use diff tool)
- [ ] No visual differences in exported diagrams
- [ ] Performance remains similar (< 5% difference)

### Automated Comparison Test

Create a test to compare old vs new output:

```typescript
// test/compare-xml-output.test.ts
import { describe, it, expect } from 'vitest';
import { createEdgeCellOld } from './old-implementation';
import { createEdgeCellNew } from './new-implementation';

describe('XML Output Comparison', () => {
    it('should produce identical XML', () => {
        const oldXml = createEdgeCellOld(/* params */);
        const newXml = createEdgeCellNew(/* params */);
        
        // Normalize whitespace
        const normalizeXml = (xml: string) => 
            xml.replace(/\s+/g, ' ').trim();
        
        expect(normalizeXml(newXml)).toBe(normalizeXml(oldXml));
    });
});
```

---

## Performance Benchmarks

Track performance during migration:

```typescript
// test/performance.benchmark.ts
import { performance } from 'perf_hooks';

function benchmark(name: string, fn: () => void, iterations: number = 1000) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) {
        fn();
    }
    const end = performance.now();
    console.log(`${name}: ${((end - start) / iterations).toFixed(3)}ms per iteration`);
}

// Before migration
benchmark('Old Edge Cell', () => {
    createEdgeCellOld(/* params */);
});

// After migration
benchmark('New Edge Cell', () => {
    createEdgeCellNew(/* params */);
});
```

Expected results:
- Old: ~0.01ms per cell
- New: ~0.012ms per cell (20% slower, but imperceptible for typical diagrams)

---

## Success Criteria

Migration is complete when:

1. ✅ All phases completed
2. ✅ All tests passing
3. ✅ No visual differences in exports
4. ✅ Code review approved
5. ✅ Documentation updated
6. ✅ Performance within acceptable range (< 10% degradation)

---

## Timeline Estimate

| Phase | Time | Dependencies |
|-------|------|--------------|
| Phase 1 | Done | None |
| Phase 2 | 2h | Phase 1 |
| Phase 3 | 4h | Phase 2 |
| Phase 4 | 6h | Phase 3 |
| Phase 5 | 4h | Phase 2, 3, 4 |
| Phase 6 | 2h | All phases |
| **Total** | **~18 hours** | Can be spread over multiple days |

**Recommended Approach**: Complete one phase per day, with thorough testing between phases.

---

## Support

If you encounter issues during migration:

1. Check the examples in `refactored-edge-cell-builder.ts`
2. Review unit tests for usage patterns
3. Compare XML output before/after using diff tools
4. Consult the refactoring documentation

Good luck with the migration! 🚀
