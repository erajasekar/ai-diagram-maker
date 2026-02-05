/**
 * Icon search term mapping and fallbacks
 */

/**
 * Map common node names to better search terms
 */
export function getOptimalSearchTerm(nodeName: string): string {
    const normalizedName = nodeName.toLowerCase().trim();

    // Direct mapping for common diagram elements
    const termMap: Record<string, string> = {
        // Flowchart elements
        'start': 'play',
        'begin': 'play',
        'process': 'gear',
        'task': 'gear',
        'action': 'gear',
        'decision': 'question',
        'choice': 'question',
        'end': 'stop',
        'finish': 'stop',
        'terminate': 'stop',

        // Architecture elements
        'server': 'server',
        'database': 'database',
        'api': 'api',
        'client': 'user',
        'user': 'user',
        'frontend': 'browser',
        'backend': 'server',
        'cache': 'redis',
        'queue': 'queue',
        'storage': 'storage',
        'load balancer': 'load-balancer',
        'loadbalancer': 'load-balancer',

        // Common tech
        'github': 'github',
        'docker': 'docker',
        'kubernetes': 'kubernetes',
        'aws': 'aws',
        'azure': 'azure',
        'gcp': 'google-cloud',
    };

    // Check for direct mapping
    if (termMap[normalizedName]) {
        return termMap[normalizedName];
    }

    // Check for partial matches
    for (const [key, value] of Object.entries(termMap)) {
        if (normalizedName.includes(key) || key.includes(normalizedName)) {
            return value;
        }
    }

    // Return original if no mapping found
    return nodeName;
}

/**
 * Get fallback search terms if primary search fails
 */
export function getFallbackSearchTerms(nodeName: string): string[] {
    const normalizedName = nodeName.toLowerCase().trim();

    const fallbackMap: Record<string, string[]> = {
        'start': ['circle', 'dot'],
        'begin': ['circle', 'dot'],
        'process': ['rectangle', 'box'],
        'task': ['rectangle', 'box'],
        'decision': ['diamond', 'branch'],
        'choice': ['diamond', 'branch'],
        'end': ['circle', 'dot'],
        'finish': ['circle', 'dot'],
    };

    return fallbackMap[normalizedName] || [];
}
