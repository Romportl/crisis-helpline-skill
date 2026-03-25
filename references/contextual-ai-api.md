# Contextual AI API Quick Reference

## Base URL
```
https://api.contextual.ai/v1
```

## Authentication
All requests require Bearer token:
```
Authorization: Bearer {your_api_key}
```

---

## Datastore Operations

### List Datastores
```bash
curl -X GET "https://api.contextual.ai/v1/datastores" \
  -H "Authorization: Bearer {api_key}"
```

### Create Datastore
```bash
curl -X POST "https://api.contextual.ai/v1/datastores" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/json" \
  -d '{"name": "My Datastore"}'
```

Response:
```json
{"id": "datastore-uuid-here", "name": "My Datastore", ...}
```

---

## Document Operations

### Upload Document
```bash
curl -X POST "https://api.contextual.ai/v1/datastores/{datastore_id}/documents" \
  -H "Authorization: Bearer {api_key}" \
  -F "file=@/path/to/document.md"
```

Response:
```json
{"id": "document-uuid-here"}
```

### List Documents
```bash
curl -X GET "https://api.contextual.ai/v1/datastores/{datastore_id}/documents" \
  -H "Authorization: Bearer {api_key}"
```

Response:
```json
{
  "total_count": 2,
  "documents": [
    {
      "id": "doc-uuid",
      "name": "document.md",
      "status": "completed",  // or "processing"
      "created_at": "2026-03-25 21:56:00.000000"
    }
  ]
}
```

### Get Document Status
```bash
curl -X GET "https://api.contextual.ai/v1/datastores/{datastore_id}/documents/{document_id}" \
  -H "Authorization: Bearer {api_key}"
```

### Delete Document
```bash
curl -X DELETE "https://api.contextual.ai/v1/datastores/{datastore_id}/documents/{document_id}" \
  -H "Authorization: Bearer {api_key}"
```

---

## Agent Operations

### List Agents
```bash
curl -X GET "https://api.contextual.ai/v1/agents" \
  -H "Authorization: Bearer {api_key}"
```

### Get Agent Details
```bash
curl -X GET "https://api.contextual.ai/v1/agents/{agent_id}" \
  -H "Authorization: Bearer {api_key}"
```

### Create Agent (Enterprise only - self-serve uses UI)
```bash
curl -X POST "https://api.contextual.ai/v1/agents" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Crisis Helplines Agent",
    "description": "RAG agent for crisis helpline queries",
    "datastore_ids": ["datastore-uuid"]
  }'
```

---

## Query Operations

### Query Agent
```bash
curl -X POST "https://api.contextual.ai/v1/agents/{agent_id}/query" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "Your question here"}
    ]
  }'
```

Response:
```json
{
  "conversation_id": "conv-uuid",
  "message_id": "msg-uuid",
  "message": {
    "content": "The grounded answer with citations...[1]()",
    "role": "assistant"
  },
  "retrieval_contents": [
    {
      "number": 1,
      "content_id": "chunk-uuid",
      "doc_name": "document-name",
      "score": 0.95,
      "ctxl_metadata": {
        "document_title": "Crisis Helplines - Region",
        "section_title": "Section Name"
      }
    }
  ],
  "attributions": [
    {
      "start_idx": 0,
      "end_idx": 100,
      "content_ids": ["chunk-uuid"]
    }
  ]
}
```

### Multi-turn Conversation
```bash
curl -X POST "https://api.contextual.ai/v1/agents/{agent_id}/query" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": "existing-conv-uuid",
    "messages": [
      {"role": "user", "content": "First question"},
      {"role": "assistant", "content": "First answer"},
      {"role": "user", "content": "Follow-up question"}
    ]
  }'
```

---

## Document Status Values

| Status | Meaning |
|--------|---------|
| `processing` | Document is being indexed |
| `completed` | Document is ready for queries |
| `failed` | Indexing failed (check document format) |

---

## Supported File Formats

- `.md` - Markdown (recommended for structured data)
- `.txt` - Plain text
- `.pdf` - PDF documents
- `.docx` - Word documents
- `.html` - HTML files

---

## Best Practices

### Document Upload
1. Wait for `status: completed` before querying
2. Use meaningful filenames (they appear in results)
3. Structure with clear headers for better chunking
4. Include metadata in document content

### Querying
1. Be specific in queries for better retrieval
2. Include location/context in the question
3. Check `retrieval_contents` scores for relevance
4. Use `attributions` to verify grounding

### Error Handling
- 401: Invalid API key
- 404: Agent or datastore not found
- 422: Invalid request format
- 429: Rate limit exceeded (wait and retry)
- 500: Server error (retry with backoff)

---

## Rate Limits

Check your plan for specific limits. General guidelines:
- Query requests: ~60/minute
- Document uploads: ~10/minute
- Implement exponential backoff on 429 errors
