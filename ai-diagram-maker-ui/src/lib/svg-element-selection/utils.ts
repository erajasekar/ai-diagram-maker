/** Utilities for DOM / string helpers used by svg-element-selection */
export const decodeHtmlEntities = (text: string): string => {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
};

export const tryAtob = (s: string): string | null => {
    try {
        return atob(s);
    } catch {
        return null;
    }
};
