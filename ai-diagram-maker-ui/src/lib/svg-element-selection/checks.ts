import { SVG_ELEMENTS } from '../editor-config';

export const isTextElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.TEXT_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.TEXT_TAGS[number]);
};

export const isShapeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.SHAPE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.SHAPE_TAGS[number]);
};

export const isEdgeElement = (element: HTMLElement): boolean => {
    return SVG_ELEMENTS.EDGE_TAGS.includes(element.tagName as typeof SVG_ELEMENTS.EDGE_TAGS[number]);
};
