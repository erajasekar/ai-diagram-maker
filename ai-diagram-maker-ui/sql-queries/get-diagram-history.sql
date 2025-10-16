-- PostgreSQL query to get all conversation history and diagram revisions for a given diagram ID
-- Replace 'YOUR_DIAGRAM_ID_HERE' with the actual diagram ID

-- Query 1: Get all conversations and revisions in chronological order
SELECT 
    dc."createdAt" as timestamp,
    dc.id as conversation_id,
    dc.prompt as user_prompt,
    dc."llmResponse" as llm_response,
    dc."inputTokens" as input_tokens,
    dc."outputTokens" as output_tokens,
    dc."totalTokens" as total_tokens,
    dc."creditsUsed" as credits_used,
    dc."costUsd" as cost_usd,
    dc."modelUsed" as model_used,
    dr.id as revision_id,
    dr.version as revision_version,
    dr."diagramCode" as diagram_code,
    dr."changeComment" as change_comment,
    dr."compilationError" as compilation_error
FROM "DiagramConversation" dc
LEFT JOIN "DiagramRevision" dr ON dc."diagramId" = dr."diagramId" 
    AND dr."createdAt" >= dc."createdAt" 
    AND dr."createdAt" < COALESCE(
        (SELECT MIN("createdAt") FROM "DiagramConversation" WHERE "diagramId" = dc."diagramId" AND "createdAt" > dc."createdAt"),
        NOW()
    )
WHERE dc."diagramId" = 'YOUR_DIAGRAM_ID_HERE'
ORDER BY dc."createdAt" ASC, dr.version ASC;


-- Query 2: Get only conversations (simpler)
SELECT 
    id,
    "createdAt" as timestamp,
    prompt as user_prompt,
    "llmResponse" as llm_response,
    "inputTokens" as input_tokens,
    "outputTokens" as output_tokens,
    "totalTokens" as total_tokens,
    "creditsUsed" as credits_used,
    "costUsd" as cost_usd,
    "modelUsed" as model_used,
    "processingTime" as processing_time_ms,
    "errorMessage" as error_message
FROM "DiagramConversation"
WHERE "diagramId" = 'YOUR_DIAGRAM_ID_HERE'
ORDER BY "createdAt" ASC;


-- Query 3: Get only diagram revisions (simpler)
SELECT 
    id,
    version,
    "diagramCode" as diagram_code,
    "changeComment" as change_comment,
    "compilationError" as compilation_error,
    "createdAt" as timestamp
FROM "DiagramRevision"
WHERE "diagramId" = 'YOUR_DIAGRAM_ID_HERE'
ORDER BY version ASC;


-- Query 4: Get latest diagram code
SELECT 
    version,
    "diagramCode" as diagram_code,
    "changeComment" as change_comment,
    "createdAt" as timestamp
FROM "DiagramRevision"
WHERE "diagramId" = 'YOUR_DIAGRAM_ID_HERE'
ORDER BY version DESC
LIMIT 1;


-- Query 5: Get statistics for a diagram
SELECT 
    COUNT(DISTINCT dc.id) as total_conversations,
    COUNT(DISTINCT dr.id) as total_revisions,
    SUM(dc."inputTokens") as total_input_tokens,
    SUM(dc."outputTokens") as total_output_tokens,
    SUM(dc."totalTokens") as total_tokens,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    AVG(dc."processingTime") as avg_processing_time_ms,
    MAX(dr.version) as latest_version
FROM "DiagramConversation" dc
LEFT JOIN "DiagramRevision" dr ON dc."diagramId" = dr."diagramId"
WHERE dc."diagramId" = 'YOUR_DIAGRAM_ID_HERE';
