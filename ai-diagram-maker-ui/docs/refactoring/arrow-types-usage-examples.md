# Arrow Type Values - Usage Examples

This document shows real examples of how arrow type values are used throughout the codebase.

## 1. Arrow Configuration Creation

### Example 1: Sequence Diagram Messages

```typescript
// In MessageCellBuilder (sequence-cell-builders.ts)
constructor() {
    // Uses factory to create sequence-specific determiner
    this.arrowDeterminer = ArrowTypeFactory.createSequenceDiagramDeterminer();
}

public build(edge: D2Edge, sourceX: number, targetX: number, messageY: number, cellId: string): string {
    // Determine arrow configuration from D2 edge
    const arrows = this.arrowDeterminer.determine(edge);
    
    // arrows might be:
    // {
    //   startArrowType: 'none',    // DRAWIO_ARROW_TYPES.NONE
    //   endArrowType: 'classic',   // DRAWIO_ARROW_TYPES.CLASSIC
    //   startFill: '0',            // DRAWIO_ARROW_FILL.HOLLOW
    //   endFill: '1'               // DRAWIO_ARROW_FILL.FILLED
    // }
}
```

### Example 2: Class Diagram Edges

```typescript
// In EdgeBuilder.getArrowConfiguration()
protected getArrowConfiguration(): ArrowConfiguration {
    const { edge, isClassDiagram } = this.context;
    
    const hasStartArrow = this.arrowValidator.isVisible(edge.srcArrow);
    const hasEndArrow = this.arrowValidator.isVisible(edge.dstArrow);
    
    const builder = new ArrowConfigurationBuilder();
    
    if (hasEndArrow) {
        // For class diagrams: uses OPEN and HOLLOW
        const arrowType = isClassDiagram 
            ? DRAWIO_ARROW_TYPES.OPEN    // 'open'
            : DRAWIO_ARROW_TYPES.CLASSIC; // 'classic'
        const fill = isClassDiagram 
            ? DRAWIO_ARROW_FILL.HOLLOW    // '0'
            : DRAWIO_ARROW_FILL.FILLED;   // '1'
        builder.withEndArrow(arrowType, fill);
    }
    
    return builder.build();
}
```

## 2. Arrow Values in Draw.io XML Generation

### Example 1: ERD Edge Style String

```typescript
// In ERDEdgeBuilder.buildStyle() - line 151
private buildStyle(arrows: ArrowConfiguration): string {
    const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=2;startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};fontSize=11;fontStyle=0;`;
    
    // Result example for standard ERD relationship:
    // "edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=2;startArrow=none;endArrow=classic;startFill=0;endFill=1;fontSize=11;fontStyle=0;"
}
```

### Example 2: Class Diagram Edge Style

```typescript
// In ClassDiagramEdgeBuilder.buildStyle() - line 200
private buildStyle(arrows: ArrowConfiguration): string {
    const baseStyle = `endArrow=${arrows.endArrowType};endFill=${arrows.endFill};startArrow=${arrows.startArrowType};startFill=${arrows.startFill};html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;`;
    
    // Result example for class diagram inheritance:
    // "endArrow=open;endFill=0;startArrow=none;startFill=0;html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;"
}
```

### Example 3: Flowchart Edge Style

```typescript
// In FlowchartEdgeBuilder.buildStyle() - line 289
private buildStyle(arrows: ArrowConfiguration): string {
    let baseStyle: string;
    if (edge.isCurve) {
        baseStyle = `edgeStyle=none;rounded=1;html=1;curved=1;startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};strokeWidth=2;labelBackgroundColor=none;`;
        
        // Result example for curved flowchart edge:
        // "edgeStyle=none;rounded=1;html=1;curved=1;startArrow=none;endArrow=classic;startFill=0;endFill=1;strokeWidth=2;labelBackgroundColor=none;"
    } else {
        baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};strokeWidth=2;`;
        
        // Result example for orthogonal flowchart edge:
        // "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=none;endArrow=classic;startFill=0;endFill=1;strokeWidth=2;"
    }
}
```

### Example 4: Sequence Diagram Message Cell XML

```typescript
// In MessageCellBuilder.build() - line 162
return `        <mxCell id="${cellId}" value="${escapedLabel}" style="startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};html=1;strokeColor=${strokeColor};strokeWidth=${strokeWidth};${dashStyle}" edge="1" parent="1">
          <mxGeometry width="${size}" height="${size}" relative="1" as="geometry">
            <mxPoint x="${sourceX}" y="${messageY}" as="sourcePoint"/>
            <mxPoint x="${targetX}" y="${messageY}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`;

// Actual XML output example:
// <mxCell id="edge-1" value="getMessage()" style="startArrow=none;endArrow=classic;startFill=0;endFill=1;html=1;strokeColor=#000000;strokeWidth=2;" edge="1" parent="1">
//   <mxGeometry width="50" height="50" relative="1" as="geometry">
//     <mxPoint x="120" y="260" as="sourcePoint"/>
//     <mxPoint x="270" y="260" as="targetPoint"/>
//   </mxGeometry>
// </mxCell>
```

## 3. Complete Usage Flow

### Scenario: Creating a Class Diagram Inheritance Arrow

```typescript
// Step 1: D2 input
const d2Edge = {
    src: 'Dog',
    dst: 'Animal',
    srcArrow: '',      // No arrow at start
    dstArrow: 'arrow', // Arrow at end
    label: ''
};

// Step 2: Determine arrow configuration
const hasStartArrow = this.arrowValidator.isVisible(d2Edge.srcArrow); // false
const hasEndArrow = this.arrowValidator.isVisible(d2Edge.dstArrow);   // true

const builder = new ArrowConfigurationBuilder();

if (hasEndArrow) {
    const arrowType = DRAWIO_ARROW_TYPES.OPEN;   // 'open' for class diagrams
    const fill = DRAWIO_ARROW_FILL.HOLLOW;        // '0' for class diagrams
    builder.withEndArrow(arrowType, fill);
}

const arrows = builder.build();
// Result: {
//   startArrowType: 'none',
//   endArrowType: 'open',
//   startFill: '0',
//   endFill: '0'
// }

// Step 3: Generate Draw.io style string
const baseStyle = `endArrow=${arrows.endArrowType};endFill=${arrows.endFill};startArrow=${arrows.startArrowType};startFill=${arrows.startFill};html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;`;
// Result: "endArrow=open;endFill=0;startArrow=none;startFill=0;html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;"

// Step 4: Generate final XML
// <mxCell id="edge-dog-animal" value="" style="endArrow=open;endFill=0;startArrow=none;startFill=0;html=1;edgeStyle=orthogonalEdgeStyle;..." edge="1" parent="1" source="dog" target="animal">
//   <mxGeometry relative="1" as="geometry"/>
// </mxCell>
```

## 4. Arrow Type Constants Mapping

### All Available Arrow Types

```typescript
DRAWIO_ARROW_TYPES = {
    NONE: 'none',       // No arrow head
    CLASSIC: 'classic', // Standard filled arrow (▶)
    OPEN: 'open',       // Hollow arrow (▷)
    BLOCK: 'block',     // Block arrow (█)
    DIAMOND: 'diamond', // Diamond arrow (◆)
    OVAL: 'oval',       // Oval arrow (●)
}
```

### Fill Values

```typescript
DRAWIO_ARROW_FILL = {
    HOLLOW: '0',  // Outlined/hollow arrow
    FILLED: '1',  // Solid/filled arrow
}
```

## 5. Usage by Diagram Type

### Flowchart Edges
```typescript
{
    startArrowType: DRAWIO_ARROW_TYPES.NONE,      // 'none'
    endArrowType: DRAWIO_ARROW_TYPES.CLASSIC,     // 'classic'
    startFill: DRAWIO_ARROW_FILL.HOLLOW,          // '0'
    endFill: DRAWIO_ARROW_FILL.FILLED             // '1'
}
// Visual: ─────────▶
```

### Class Diagram Inheritance
```typescript
{
    startArrowType: DRAWIO_ARROW_TYPES.NONE,      // 'none'
    endArrowType: DRAWIO_ARROW_TYPES.OPEN,        // 'open'
    startFill: DRAWIO_ARROW_FILL.HOLLOW,          // '0'
    endFill: DRAWIO_ARROW_FILL.HOLLOW             // '0'
}
// Visual: ─────────▷
```

### Sequence Diagram Request
```typescript
{
    startArrowType: DRAWIO_ARROW_TYPES.NONE,      // 'none'
    endArrowType: DRAWIO_ARROW_TYPES.CLASSIC,     // 'classic'
    startFill: DRAWIO_ARROW_FILL.HOLLOW,          // '0'
    endFill: DRAWIO_ARROW_FILL.FILLED             // '1'
}
// Visual: ─────────▶
```

### Bidirectional Flow
```typescript
{
    startArrowType: DRAWIO_ARROW_TYPES.CLASSIC,   // 'classic'
    endArrowType: DRAWIO_ARROW_TYPES.CLASSIC,     // 'classic'
    startFill: DRAWIO_ARROW_FILL.FILLED,          // '1'
    endFill: DRAWIO_ARROW_FILL.FILLED             // '1'
}
// Visual: ◀─────────▶
```

### ERD Relationship
```typescript
{
    startArrowType: DRAWIO_ARROW_TYPES.NONE,      // 'none'
    endArrowType: DRAWIO_ARROW_TYPES.CLASSIC,     // 'classic'
    startFill: DRAWIO_ARROW_FILL.HOLLOW,          // '0'
    endFill: DRAWIO_ARROW_FILL.FILLED             // '1'
}
// Visual: ─────────▶
```

## 6. Factory Method Usage

### Creating Determiners

```typescript
// For sequence diagrams
const sequenceDeterminer = ArrowTypeFactory.createSequenceDiagramDeterminer();
const arrows1 = sequenceDeterminer.determine(edge);
// Result: classic filled arrows

// For class diagrams
const classDeterminer = ArrowTypeFactory.createClassDiagramDeterminer();
const arrows2 = classDeterminer.determine(edge);
// Result: open hollow arrows

// For flowcharts
const flowchartDeterminer = ArrowTypeFactory.createFlowchartDeterminer();
const arrows3 = flowchartDeterminer.determine(edge);
// Result: classic filled arrows
```

### Creating Static Configurations

```typescript
// No arrows
const noArrows = ArrowTypeFactory.createNoArrows();
// Result: { startArrowType: 'none', endArrowType: 'none', startFill: '0', endFill: '0' }

// Bidirectional arrows
const bidirectional = ArrowTypeFactory.createBidirectional();
// Result: { startArrowType: 'classic', endArrowType: 'classic', startFill: '1', endFill: '1' }

// Custom bidirectional with open arrows
const customBidirectional = ArrowTypeFactory.createBidirectional(
    DRAWIO_ARROW_TYPES.OPEN,
    DRAWIO_ARROW_FILL.HOLLOW
);
// Result: { startArrowType: 'open', endArrowType: 'open', startFill: '0', endFill: '0' }
```

## 7. Builder Pattern Examples

### Simple Arrow Configuration

```typescript
const config = new ArrowConfigurationBuilder()
    .withEndArrow(DRAWIO_ARROW_TYPES.CLASSIC, DRAWIO_ARROW_FILL.FILLED)
    .build();
// Result: { startArrowType: 'none', endArrowType: 'classic', startFill: '0', endFill: '1' }
```

### Complex Arrow Configuration

```typescript
const config = new ArrowConfigurationBuilder()
    .withStartArrow(DRAWIO_ARROW_TYPES.DIAMOND, DRAWIO_ARROW_FILL.FILLED)
    .withEndArrow(DRAWIO_ARROW_TYPES.BLOCK, DRAWIO_ARROW_FILL.HOLLOW)
    .build();
// Result: { startArrowType: 'diamond', endArrowType: 'block', startFill: '1', endFill: '0' }
```

## 8. Real Draw.io XML Output Examples

### Example 1: Simple Flowchart Arrow

```xml
<mxCell id="edge-1" 
        value="Process" 
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=none;endArrow=classic;startFill=0;endFill=1;strokeWidth=2;" 
        edge="1" 
        parent="1" 
        source="node-1" 
        target="node-2">
    <mxGeometry relative="1" as="geometry"/>
</mxCell>
```

### Example 2: Class Diagram Inheritance

```xml
<mxCell id="edge-2" 
        value="" 
        style="endArrow=open;endFill=0;startArrow=none;startFill=0;html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;" 
        edge="1" 
        parent="1" 
        source="dog" 
        target="animal">
    <mxGeometry relative="1" as="geometry"/>
</mxCell>
```

### Example 3: Bidirectional Communication

```xml
<mxCell id="edge-3" 
        value="sync" 
        style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=classic;endArrow=classic;startFill=1;endFill=1;strokeWidth=2;" 
        edge="1" 
        parent="1" 
        source="server" 
        target="client">
    <mxGeometry relative="1" as="geometry"/>
</mxCell>
```

## Summary

Arrow values flow through the system in this order:

1. **Input**: D2 edge with `srcArrow` and `dstArrow` properties
2. **Validation**: `ArrowPresenceValidator.isVisible()` checks if arrow should be shown
3. **Configuration**: `ArrowConfigurationBuilder` creates typed arrow config
4. **Factory**: `ArrowTypeFactory` provides diagram-specific defaults
5. **Style Generation**: Arrow values interpolated into Draw.io style strings
6. **XML Output**: Final XML with arrow properties embedded in style attribute

The type-safe constants ensure that only valid arrow type and fill values are used throughout this entire flow.
