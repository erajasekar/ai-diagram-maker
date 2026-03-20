/**
 * User IDs excluded from diagram / conversation analysis scripts.
 * Landing-page free tools use a dedicated user; those rows skew metrics.
 */
export const LANDING_PAGE_TOOLS_USER_ID = '621da224-e4f9-4b6a-a759-51cafd3a818c';

export const EXCLUDED_ANALYSIS_USER_IDS = new Set<string>([LANDING_PAGE_TOOLS_USER_ID]);
