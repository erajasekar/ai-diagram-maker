/**
 * Fluent style builder for Draw.io cells
 * Separates style logic from XML generation for better maintainability
 */

/**
 * Type-safe style property builder
 */
export class StyleBuilder {
    private properties: Map<string, string | number> = new Map();

    // ============================================================================
    // EDGE STYLES
    // ============================================================================

    edgeStyle(value: 'orthogonalEdgeStyle' | 'none'): this {
        this.properties.set('edgeStyle', value);
        return this;
    }

    orthogonal(): this {
        return this.edgeStyle('orthogonalEdgeStyle');
    }

    curved(enabled: boolean = true): this {
        if (enabled) {
            this.properties.set('curved', '1');
            this.properties.set('rounded', '1');
        }
        return this;
    }

    rounded(enabled: boolean = true): this {
        this.properties.set('rounded', enabled ? '1' : '0');
        return this;
    }

    orthogonalLoop(enabled: boolean = true): this {
        this.properties.set('orthogonalLoop', enabled ? '1' : '0');
        return this;
    }

    jettySize(size: number): this {
        this.properties.set('jettySize', size);
        return this;
    }

    // ============================================================================
    // ARROWS
    // ============================================================================

    startArrow(type: string): this {
        this.properties.set('startArrow', type);
        return this;
    }

    endArrow(type: string): this {
        this.properties.set('endArrow', type);
        return this;
    }

    startFill(filled: '0' | '1'): this {
        this.properties.set('startFill', filled);
        return this;
    }

    endFill(filled: '0' | '1'): this {
        this.properties.set('endFill', filled);
        return this;
    }

    // ============================================================================
    // COLORS
    // ============================================================================

    fillColor(color: string): this {
        this.properties.set('fillColor', color);
        return this;
    }

    strokeColor(color: string): this {
        this.properties.set('strokeColor', color);
        return this;
    }

    fontColor(color: string): this {
        this.properties.set('fontColor', color);
        return this;
    }

    labelBackgroundColor(color: string): this {
        this.properties.set('labelBackgroundColor', color);
        return this;
    }

    // ============================================================================
    // STROKE
    // ============================================================================

    strokeWidth(width: number): this {
        this.properties.set('strokeWidth', width);
        return this;
    }

    dashed(pattern?: string): this {
        this.properties.set('dashed', '1');
        if (pattern) {
            this.properties.set('dashPattern', pattern);
        }
        return this;
    }

    // ============================================================================
    // TEXT & FONT
    // ============================================================================

    html(enabled: boolean = true): this {
        this.properties.set('html', enabled ? '1' : '0');
        return this;
    }

    fontSize(size: number): this {
        this.properties.set('fontSize', size);
        return this;
    }

    fontStyle(style: number): this {
        this.properties.set('fontStyle', style);
        return this;
    }

    whiteSpace(value: 'wrap' | 'nowrap'): this {
        this.properties.set('whiteSpace', value);
        return this;
    }

    align(value: 'left' | 'center' | 'right'): this {
        this.properties.set('align', value);
        return this;
    }

    verticalAlign(value: 'top' | 'middle' | 'bottom'): this {
        this.properties.set('verticalAlign', value);
        return this;
    }

    // ============================================================================
    // SPACING
    // ============================================================================

    spacingLeft(value: number): this {
        this.properties.set('spacingLeft', value);
        return this;
    }

    spacingTop(value: number): this {
        this.properties.set('spacingTop', value);
        return this;
    }

    spacingRight(value: number): this {
        this.properties.set('spacingRight', value);
        return this;
    }

    spacingBottom(value: number): this {
        this.properties.set('spacingBottom', value);
        return this;
    }

    // ============================================================================
    // SHAPES
    // ============================================================================

    shape(name: string): this {
        this.properties.set('shape', name);
        return this;
    }

    aspectFixed(enabled: boolean = true): this {
        if (enabled) {
            this.properties.set('aspect', 'fixed');
        }
        return this;
    }

    // ============================================================================
    // CONNECTION POINTS (EXIT/ENTRY)
    // ============================================================================

    exitX(value: number): this {
        this.properties.set('exitX', value);
        return this;
    }

    exitY(value: number): this {
        this.properties.set('exitY', value);
        return this;
    }

    exitDx(value: number): this {
        this.properties.set('exitDx', value);
        return this;
    }

    exitDy(value: number): this {
        this.properties.set('exitDy', value);
        return this;
    }

    entryX(value: number): this {
        this.properties.set('entryX', value);
        return this;
    }

    entryY(value: number): this {
        this.properties.set('entryY', value);
        return this;
    }

    entryDx(value: number): this {
        this.properties.set('entryDx', value);
        return this;
    }

    entryDy(value: number): this {
        this.properties.set('entryDy', value);
        return this;
    }

    // ============================================================================
    // UTILITY METHODS
    // ============================================================================

    /**
     * Set multiple properties from an object
     */
    setProperties(props: Record<string, string | number | undefined>): this {
        Object.entries(props).forEach(([key, value]) => {
            if (value !== undefined) {
                this.properties.set(key, value);
            }
        });
        return this;
    }

    /**
     * Set a custom property
     */
    set(key: string, value: string | number): this {
        this.properties.set(key, value);
        return this;
    }

    /**
     * Merge with another style string (useful for base styles)
     */
    merge(styleString: string): this {
        if (!styleString) return this;

        styleString.split(';').forEach((pair) => {
            const [key, value] = pair.split('=');
            if (key && value) {
                this.properties.set(key.trim(), value.trim());
            }
        });
        return this;
    }

    /**
     * Build the final style string
     */
    build(): string {
        return Array.from(this.properties.entries())
            .map(([key, value]) => `${key}=${value}`)
            .join(';')
            .concat(';'); // Trailing semicolon for Draw.io format
    }

    /**
     * Create a new StyleBuilder from an existing style string
     */
    static from(styleString: string): StyleBuilder {
        const builder = new StyleBuilder();
        builder.merge(styleString);
        return builder;
    }
}

// ============================================================================
// PRESET BUILDERS
// ============================================================================

/**
 * Pre-configured style builders for common patterns
 */
export class StylePresets {
    /**
     * Standard orthogonal edge style
     */
    static orthogonalEdge(): StyleBuilder {
        return new StyleBuilder()
            .orthogonal()
            .rounded(false)
            .orthogonalLoop(true)
            .jettySize('auto' as any)
            .html();
    }

    /**
     * Curved edge style
     */
    static curvedEdge(): StyleBuilder {
        return new StyleBuilder().edgeStyle('none').curved(true).html();
    }

    /**
     * Basic vertex style
     */
    static vertex(): StyleBuilder {
        return new StyleBuilder().html().whiteSpace('wrap');
    }

    /**
     * Rectangle with rounded corners
     */
    static roundedRectangle(): StyleBuilder {
        return StylePresets.vertex().rounded(true);
    }

    /**
     * Text box style
     */
    static textBox(): StyleBuilder {
        return new StyleBuilder()
            .html()
            .whiteSpace('wrap')
            .align('left')
            .verticalAlign('top')
            .spacingLeft(10)
            .spacingTop(10);
    }
}
