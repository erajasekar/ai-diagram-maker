/**
 * Arrow Type Configuration
 * Determines arrow types and fills for sequence diagram messages using typed constants
 */

import type { D2Edge } from '@/types/drawio';
import { 
    DRAWIO_ARROW_TYPES, 
    DRAWIO_ARROW_FILL,
    type DrawioArrowType,
    type DrawioArrowFill 
} from '@/lib/constants/drawio-constants';

/**
 * Arrow configuration for message edges
 * Uses typed constants for type safety
 */
export interface ArrowConfiguration {
    startArrowType: DrawioArrowType;
    endArrowType: DrawioArrowType;
    startFill: DrawioArrowFill;
    endFill: DrawioArrowFill;
}

/**
 * Arrow configuration builder
 * Provides fluent API for constructing arrow configurations
 */
export class ArrowConfigurationBuilder {
    private config: ArrowConfiguration;

    constructor() {
        this.config = {
            startArrowType: DRAWIO_ARROW_TYPES.NONE,
            endArrowType: DRAWIO_ARROW_TYPES.NONE,
            startFill: DRAWIO_ARROW_FILL.HOLLOW,
            endFill: DRAWIO_ARROW_FILL.HOLLOW,
        };
    }

    /**
     * Set start arrow type and fill
     */
    public withStartArrow(type: DrawioArrowType, fill: DrawioArrowFill): this {
        this.config.startArrowType = type;
        this.config.startFill = fill;
        return this;
    }

    /**
     * Set end arrow type and fill
     */
    public withEndArrow(type: DrawioArrowType, fill: DrawioArrowFill): this {
        this.config.endArrowType = type;
        this.config.endFill = fill;
        return this;
    }

    /**
     * Build the arrow configuration
     */
    public build(): ArrowConfiguration {
        return { ...this.config };
    }
}

/**
 * Arrow presence validator
 * Encapsulates logic for determining if an arrow should be visible
 */
export class ArrowPresenceValidator {
    /**
     * Check if arrow value indicates a visible arrow
     */
    public isVisible(arrowValue: string | undefined): boolean {
        if (!arrowValue) return false;
        if (arrowValue === '') return false;
        if (arrowValue === 'none') return false;
        return true;
    }
}

/**
 * Arrow type determiner for message edges
 * Analyzes D2 edge properties to determine appropriate arrow styling
 * Uses Strategy pattern for flexibility in arrow type determination
 */
export class ArrowTypeDeterminer {
    private readonly validator: ArrowPresenceValidator;
    private readonly defaultArrowType: DrawioArrowType;
    private readonly defaultFill: DrawioArrowFill;

    constructor(
        defaultArrowType: DrawioArrowType = DRAWIO_ARROW_TYPES.CLASSIC,
        defaultFill: DrawioArrowFill = DRAWIO_ARROW_FILL.FILLED
    ) {
        this.validator = new ArrowPresenceValidator();
        this.defaultArrowType = defaultArrowType;
        this.defaultFill = defaultFill;
    }

    /**
     * Determine arrow configuration from D2 edge properties
     */
    public determine(edge: D2Edge): ArrowConfiguration {
        const builder = new ArrowConfigurationBuilder();

        const hasStartArrow = this.validator.isVisible(edge.srcArrow);
        const hasEndArrow = this.validator.isVisible(edge.dstArrow);

        if (hasStartArrow) {
            builder.withStartArrow(this.defaultArrowType, this.defaultFill);
        }

        if (hasEndArrow) {
            builder.withEndArrow(this.defaultArrowType, this.defaultFill);
        }

        return builder.build();
    }
}

/**
 * Arrow type factory
 * Provides convenient factory methods for common arrow configurations
 */
export class ArrowTypeFactory {
    /**
     * Create determiner for sequence diagram messages (filled classic arrows)
     */
    public static createSequenceDiagramDeterminer(): ArrowTypeDeterminer {
        return new ArrowTypeDeterminer(
            DRAWIO_ARROW_TYPES.CLASSIC,
            DRAWIO_ARROW_FILL.FILLED
        );
    }

    /**
     * Create determiner for class diagrams (open hollow arrows)
     */
    public static createClassDiagramDeterminer(): ArrowTypeDeterminer {
        return new ArrowTypeDeterminer(
            DRAWIO_ARROW_TYPES.OPEN,
            DRAWIO_ARROW_FILL.HOLLOW
        );
    }

    /**
     * Create determiner for flowcharts (filled classic arrows)
     */
    public static createFlowchartDeterminer(): ArrowTypeDeterminer {
        return new ArrowTypeDeterminer(
            DRAWIO_ARROW_TYPES.CLASSIC,
            DRAWIO_ARROW_FILL.FILLED
        );
    }

    /**
     * Create a no-arrow configuration
     */
    public static createNoArrows(): ArrowConfiguration {
        return new ArrowConfigurationBuilder().build();
    }

    /**
     * Create a bidirectional arrow configuration
     */
    public static createBidirectional(
        arrowType: DrawioArrowType = DRAWIO_ARROW_TYPES.CLASSIC,
        fill: DrawioArrowFill = DRAWIO_ARROW_FILL.FILLED
    ): ArrowConfiguration {
        return new ArrowConfigurationBuilder()
            .withStartArrow(arrowType, fill)
            .withEndArrow(arrowType, fill)
            .build();
    }
}
