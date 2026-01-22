# Arrow Types Refactoring

## Overview

Refactored the arrow type configuration system to eliminate free-form strings and apply object-oriented principles for improved type safety, readability, and maintainability.

## Changes Made

### 1. Added Type-Safe Constants (`drawio-constants.ts`)

```typescript
export const DRAWIO_ARROW_TYPES = {
    NONE: 'none',
    CLASSIC: 'classic',
    OPEN: 'open',
    BLOCK: 'block',
    DIAMOND: 'diamond',
    OVAL: 'oval',
} as const;

export const DRAWIO_ARROW_FILL = {
    HOLLOW: '0',
    FILLED: '1',
} as const;
```

**Benefits:**
- Type-safe arrow type and fill values
- Autocomplete support in IDEs
- Compile-time checking prevents typos
- Easy to extend with new arrow types

### 2. Enhanced `ArrowConfiguration` Interface

**Before:**
```typescript
export interface ArrowConfiguration {
    startArrowType: string;  // Any string allowed
    endArrowType: string;
    startFill: string;
    endFill: string;
}
```

**After:**
```typescript
export interface ArrowConfiguration {
    startArrowType: DrawioArrowType;  // Only valid arrow types
    endArrowType: DrawioArrowType;
    startFill: DrawioArrowFill;       // Only '0' or '1'
    endFill: DrawioArrowFill;
}
```

**Benefits:**
- Prevents invalid arrow type values at compile time
- Self-documenting code with clear type constraints

### 3. Object-Oriented Refactoring (`arrow-types.ts`)

Introduced several OOP design patterns:

#### **Builder Pattern: `ArrowConfigurationBuilder`**

Provides fluent API for constructing arrow configurations:

```typescript
const config = new ArrowConfigurationBuilder()
    .withStartArrow(DRAWIO_ARROW_TYPES.CLASSIC, DRAWIO_ARROW_FILL.FILLED)
    .withEndArrow(DRAWIO_ARROW_TYPES.OPEN, DRAWIO_ARROW_FILL.HOLLOW)
    .build();
```

**Benefits:**
- Immutable configuration objects
- Clear, readable construction syntax
- Easy to add optional configuration steps

#### **Single Responsibility: `ArrowPresenceValidator`**

Extracted arrow validation logic into dedicated class:

```typescript
export class ArrowPresenceValidator {
    public isVisible(arrowValue: string | undefined): boolean {
        if (!arrowValue) return false;
        if (arrowValue === '') return false;
        if (arrowValue === 'none') return false;
        return true;
    }
}
```

**Benefits:**
- Single responsibility principle
- Reusable validation logic
- Easy to test in isolation
- Centralized validation rules

#### **Dependency Injection: `ArrowTypeDeterminer`**

Made arrow type and fill configurable via constructor:

```typescript
export class ArrowTypeDeterminer {
    constructor(
        defaultArrowType: DrawioArrowType = DRAWIO_ARROW_TYPES.CLASSIC,
        defaultFill: DrawioArrowFill = DRAWIO_ARROW_FILL.FILLED
    ) {
        // Configuration stored in private fields
    }
}
```

**Benefits:**
- Flexible configuration
- Easy to test with different defaults
- Follows dependency injection principle

#### **Factory Pattern: `ArrowTypeFactory`**

Provides convenient factory methods for common configurations:

```typescript
export class ArrowTypeFactory {
    public static createSequenceDiagramDeterminer(): ArrowTypeDeterminer {
        return new ArrowTypeDeterminer(
            DRAWIO_ARROW_TYPES.CLASSIC,
            DRAWIO_ARROW_FILL.FILLED
        );
    }

    public static createClassDiagramDeterminer(): ArrowTypeDeterminer {
        return new ArrowTypeDeterminer(
            DRAWIO_ARROW_TYPES.OPEN,
            DRAWIO_ARROW_FILL.HOLLOW
        );
    }

    public static createBidirectional(
        arrowType: DrawioArrowType = DRAWIO_ARROW_TYPES.CLASSIC,
        fill: DrawioArrowFill = DRAWIO_ARROW_FILL.FILLED
    ): ArrowConfiguration {
        // Returns pre-configured bidirectional arrows
    }
}
```

**Benefits:**
- Clear intent with named factory methods
- Encapsulates common configurations
- Easy to add new diagram-specific determiners
- Reduces boilerplate in consuming code

### 4. Updated All References

#### **Sequence Diagram** (`sequence-cell-builders.ts`)

**Before:**
```typescript
constructor() {
    this.arrowDeterminer = new ArrowTypeDeterminer();
}
```

**After:**
```typescript
constructor() {
    this.arrowDeterminer = ArrowTypeFactory.createSequenceDiagramDeterminer();
}
```

#### **Edge Cell Builder** (`edge-cell-builder.ts`)

**Before:**
```typescript
protected getArrowConfiguration(): ArrowConfiguration {
    const hasStartArrow = edge.srcArrow && edge.srcArrow !== 'none' && edge.srcArrow !== '';
    const arrowType = isClassDiagram ? 'open' : 'classic';  // String literals
    
    return {
        startArrowType: hasStartArrow ? arrowType : 'none',
        startFill: isClassDiagram ? '0' : hasStartArrow ? '1' : '0',
        // ...
    };
}
```

**After:**
```typescript
protected getArrowConfiguration(): ArrowConfiguration {
    const hasStartArrow = this.arrowValidator.isVisible(edge.srcArrow);
    const builder = new ArrowConfigurationBuilder();
    
    if (hasStartArrow) {
        const arrowType = isClassDiagram 
            ? DRAWIO_ARROW_TYPES.OPEN 
            : DRAWIO_ARROW_TYPES.CLASSIC;
        const fill = isClassDiagram 
            ? DRAWIO_ARROW_FILL.HOLLOW 
            : DRAWIO_ARROW_FILL.FILLED;
        builder.withStartArrow(arrowType, fill);
    }
    
    return builder.build();
}
```

## Design Patterns Applied

| Pattern | Class/Method | Purpose |
|---------|-------------|---------|
| **Builder** | `ArrowConfigurationBuilder` | Fluent API for constructing configurations |
| **Factory** | `ArrowTypeFactory` | Create common configurations with clear intent |
| **Strategy** | `ArrowTypeDeterminer` | Pluggable arrow determination logic |
| **Single Responsibility** | `ArrowPresenceValidator` | Dedicated validation logic |
| **Dependency Injection** | `ArrowTypeDeterminer` constructor | Configurable defaults |

## Benefits

### Type Safety
- ✅ Compile-time checking of arrow types and fills
- ✅ Eliminates string literal typos (e.g., `'clasic'` vs `'classic'`)
- ✅ IDE autocomplete for all arrow constants

### Maintainability
- ✅ Single source of truth for arrow types
- ✅ Easy to add new arrow types (just add to constants)
- ✅ Clear separation of concerns with dedicated classes

### Readability
- ✅ Self-documenting code with named constants
- ✅ Clear intent with factory methods
- ✅ Fluent builder API reads like natural language

### Testability
- ✅ Each class has single responsibility
- ✅ Easy to mock dependencies
- ✅ Factory methods simplify test setup

### Extensibility
- ✅ Easy to add new diagram types (create new factory method)
- ✅ Easy to add new arrow styles (add to constants)
- ✅ Strategy pattern allows custom arrow determination logic

## Future Enhancements

1. **Add remaining Draw.io arrow types:**
   - Block arrows for emphasis
   - Diamond arrows for aggregation
   - Oval arrows for composition

2. **Create diagram-specific strategies:**
   - ERD-specific arrow rules
   - Flowchart-specific arrow rules
   - Custom user-defined arrow schemes

3. **Add arrow style customization:**
   - Arrow size configuration
   - Arrow color inheritance
   - Custom arrow patterns

## Migration Guide

### For New Code

Use the factory methods:
```typescript
// Sequence diagrams
const determiner = ArrowTypeFactory.createSequenceDiagramDeterminer();

// Class diagrams
const determiner = ArrowTypeFactory.createClassDiagramDeterminer();

// Custom configurations
const config = new ArrowConfigurationBuilder()
    .withStartArrow(DRAWIO_ARROW_TYPES.DIAMOND, DRAWIO_ARROW_FILL.FILLED)
    .withEndArrow(DRAWIO_ARROW_TYPES.BLOCK, DRAWIO_ARROW_FILL.HOLLOW)
    .build();
```

### For Existing Code

Replace string literals with constants:
```typescript
// Before
const arrowType = 'classic';
const fill = '1';

// After
const arrowType = DRAWIO_ARROW_TYPES.CLASSIC;
const fill = DRAWIO_ARROW_FILL.FILLED;
```

## Verification

- ✅ TypeScript compilation: `npx tsc --noEmit` passes
- ✅ No linter errors
- ✅ All references updated
- ✅ Type safety enforced throughout codebase

## Files Modified

1. `/src/lib/constants/drawio-constants.ts` - Added arrow constants
2. `/src/lib/converters/drawio/cells/cell-builder-types.ts` - Updated interface
3. `/src/lib/converters/diagram-types/sequence-diagram/arrow-types.ts` - Complete refactor
4. `/src/lib/converters/drawio/cells/edge-cell-builder.ts` - Use constants
5. `/src/lib/converters/diagram-types/sequence-diagram/sequence-cell-builders.ts` - Use factory

## Summary

This refactoring transformed a string-based configuration system into a type-safe, object-oriented design that follows SOLID principles and common design patterns. The code is now more maintainable, testable, and less prone to errors.
