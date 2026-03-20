-- PostgreSQL query to extract user prompts from diagram conversations
-- Excludes users whose fullName contains "Raja"
-- Excludes landing-page free-tools user (621da224-e4f9-4b6a-a759-51cafd3a818c)

SELECT 
    dc.id AS conversation_id,
    dc."userId" AS user_id,
    u.email AS user_email,
    u."fullName" AS user_fullname,
    u.username AS user_username,
    dc."diagramId" AS diagram_id,
    dc."workspaceId" AS workspace_id,
    dc.prompt AS user_prompt,
    dc."llmResponse" AS llm_response,
    dc."modelUsed" AS model_used,
    dc."inputTokens" AS input_tokens,
    dc."outputTokens" AS output_tokens,
    dc."totalTokens" AS total_tokens,
    dc."creditsUsed" AS credits_used,
    dc."costUsd" AS cost_usd,
    dc."processingTime" AS processing_time_ms,
    dc."errorMessage" AS error_message,
    dc."createdAt" AS created_at
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
ORDER BY dc."createdAt" DESC;

-- Alternative query: Get only the prompt text (simplified output)
SELECT 
    dc.prompt AS user_prompt,
    u.email AS user_email,
    u."fullName" AS user_fullname,
    dc."createdAt" AS created_at
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
ORDER BY dc."createdAt" DESC;

-- Query with diagram information included
SELECT 
    dc.id AS conversation_id,
    dc.prompt AS user_prompt,
    u.email AS user_email,
    u."fullName" AS user_fullname,
    d.title AS diagram_title,
    w.name AS workspace_name,
    dc."createdAt" AS created_at
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
LEFT JOIN "Diagram" d ON dc."diagramId" = d.id
LEFT JOIN "Workspace" w ON dc."workspaceId" = w.id
WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
ORDER BY dc."createdAt" DESC;

-- Export to CSV format (copy command)
-- COPY (
--     SELECT 
--         dc.id AS conversation_id,
--         dc.prompt AS user_prompt,
--         u.email AS user_email,
--         u."fullName" AS user_fullname,
--         dc."createdAt" AS created_at
--     FROM "DiagramConversation" dc
--     INNER JOIN "Users" u ON dc."userId" = u.id
--     WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
--         AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
--     ORDER BY dc."createdAt" DESC
-- ) TO '/path/to/output.csv' WITH CSV HEADER;
