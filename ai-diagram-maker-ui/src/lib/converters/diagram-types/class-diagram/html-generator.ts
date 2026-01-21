/**
 * Class Diagram HTML Generator
 * Generates HTML content for UML class diagram cells
 */

import type { D2ClassField, D2ClassMethod, D2Visibility } from '@/types/drawio';
import { D2_VISIBILITY } from '@/types/drawio';

/**
 * Visibility symbol converter for UML notation
 */
export class VisibilityConverter {
    /**
     * Convert D2 visibility modifier to UML prefix symbol
     * - public: +
     * - private: -
     * - protected: #
     */
    public toUmlSymbol(visibility: D2Visibility | undefined): string {
        return visibility ? D2_VISIBILITY[visibility] : D2_VISIBILITY.public;
    }
}

/**
 * Field line formatter for class diagrams
 */
class FieldLineFormatter {
    constructor(private visibilityConverter: VisibilityConverter) { }

    /**
     * Format a field as a line: "+ name: type"
     */
    public format(field: D2ClassField): string {
        const prefix = this.visibilityConverter.toUmlSymbol(field.visibility);
        return `${prefix} ${field.name}: ${field.type}`;
    }

    /**
     * Format as HTML paragraph
     */
    public formatAsHtml(field: D2ClassField): string {
        const line = this.format(field);
        return `<p style="margin:0px;margin-left:4px;">${line}</p>`;
    }
}

/**
 * Method line formatter for class diagrams
 */
class MethodLineFormatter {
    constructor(private visibilityConverter: VisibilityConverter) { }

    /**
     * Format a method as a line: "+ name: returnType"
     */
    public format(method: D2ClassMethod): string {
        const prefix = this.visibilityConverter.toUmlSymbol(method.visibility);
        const returnType = method.return ? `: ${method.return}` : '';
        return `${prefix} ${method.name}${returnType}`;
    }

    /**
     * Format as HTML paragraph
     */
    public formatAsHtml(method: D2ClassMethod): string {
        const line = this.format(method);
        return `<p style="margin:0px;margin-left:4px;">${line}</p>`;
    }
}

/**
 * Class header HTML builder
 */
class ClassHeaderBuilder {
    /**
     * Build HTML for class header with name and background color
     */
    public build(className: string, backgroundColor: string, textColor: string): string {
        return `<p style="margin:0px;margin-top:4px;text-align:center;background-color:${backgroundColor};"><b style="color: ${textColor};">${className}</b></p>`;
    }
}

/**
 * Class diagram HTML content generator
 * Generates complete HTML content for UML class cells
 */
export class ClassHtmlContentGenerator {
    private readonly visibilityConverter: VisibilityConverter;
    private readonly fieldFormatter: FieldLineFormatter;
    private readonly methodFormatter: MethodLineFormatter;
    private readonly headerBuilder: ClassHeaderBuilder;

    constructor() {
        this.visibilityConverter = new VisibilityConverter();
        this.fieldFormatter = new FieldLineFormatter(this.visibilityConverter);
        this.methodFormatter = new MethodLineFormatter(this.visibilityConverter);
        this.headerBuilder = new ClassHeaderBuilder();
    }

    /**
     * Generate complete HTML content for a class cell
     * Includes header, fields section (if any), and methods section (if any)
     */
    public generate(
        className: string,
        fields: D2ClassField[],
        methods: D2ClassMethod[],
        headerBgColor: string,
        headerTextColor: string
    ): string {
        const parts: string[] = [];

        // Add header
        parts.push(this.headerBuilder.build(className, headerBgColor, headerTextColor));

        // Add fields section if present
        if (fields.length > 0) {
            parts.push(this.generateFieldsSection(fields));
        }

        // Add methods section if present
        if (methods.length > 0) {
            parts.push(this.generateMethodsSection(methods));
        }

        return parts.join('');
    }

    /**
     * Generate fields section with separator
     */
    private generateFieldsSection(fields: D2ClassField[]): string {
        const parts: string[] = ['<hr size="1">'];

        fields.forEach(field => {
            parts.push(this.fieldFormatter.formatAsHtml(field));
        });

        return parts.join('');
    }

    /**
     * Generate methods section with separator
     */
    private generateMethodsSection(methods: D2ClassMethod[]): string {
        const parts: string[] = ['<hr size="1">'];

        methods.forEach(method => {
            parts.push(this.methodFormatter.formatAsHtml(method));
        });

        return parts.join('');
    }
}

/**
 * Content metrics analyzer for class diagrams
 * Analyzes field and method content to determine sizing requirements
 */
export class ClassContentMetricsAnalyzer {
    private readonly visibilityConverter: VisibilityConverter;
    private readonly fieldFormatter: FieldLineFormatter;
    private readonly methodFormatter: MethodLineFormatter;

    constructor() {
        this.visibilityConverter = new VisibilityConverter();
        this.fieldFormatter = new FieldLineFormatter(this.visibilityConverter);
        this.methodFormatter = new MethodLineFormatter(this.visibilityConverter);
    }

    /**
     * Compute content metrics for class diagram (max line length, field/method counts)
     */
    public analyze(
        className: string,
        fields: D2ClassField[],
        methods: D2ClassMethod[]
    ): {
        maxLineChars: number;
        fieldCount: number;
        methodCount: number;
    } {
        const fieldLines = fields.map(f => this.fieldFormatter.format(f));
        const methodLines = methods.map(m => this.methodFormatter.format(m));

        const maxLineChars = this.calculateMaxLineLength(className, fieldLines, methodLines);

        return {
            maxLineChars,
            fieldCount: fields.length,
            methodCount: methods.length,
        };
    }

    /**
     * Calculate maximum line length across all content
     */
    private calculateMaxLineLength(
        className: string,
        fieldLines: string[],
        methodLines: string[]
    ): number {
        return Math.max(
            className.length,
            ...fieldLines.map(l => l.length),
            ...methodLines.map(l => l.length),
            0
        );
    }
}
