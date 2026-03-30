/**
 * Registry for debounced property saves in the bottom properties panel.
 *
 * The properties panel uses debounced updates so rapid typing doesn't trigger
 * heavy operations. When the user clicks actions that depend on the *latest*
 * D2 code (e.g. Convert/Export), we can flush pending debounced saves.
 */

export type FlushFn = () => void;

const flushers = new Set<FlushFn>();

export function registerPropertySaveFlusher(flush: FlushFn): () => void {
    flushers.add(flush);
    return () => {
        flushers.delete(flush);
    };
}

export function flushPendingPropertySaves(): void {
    // Copy so a flusher can unregister itself while flushing.
    const list = Array.from(flushers);
    for (const flush of list) {
        try {
            flush();
        } catch (e) {
            // Swallow errors so one bad flusher doesn't break conversion.
        }
    }
}
