# RAG and embeddings: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

Two screens, in the **AI/ML** section of the sidebar, work with retrieval and embeddings.

| Screen | Address | Use it to |
|---|---|---|
| RAG | `#/rag` | run a retrieval query, and list, reindex and delete indexed documents |
| Embeddings | `#/embeddings` | manage embedding providers, generate an embedding, and see the cache statistics |

Paging, sorting and searching in tables are described in the [console guide](../console-shell/user.md).

## Prerequisites

- A browser. The desktop application does not carry these functions, so there the screens show an error instead.
- A session: [sign in](../sign-in/user.md) first.
- For a query, a namespace that already holds indexed documents. This console cannot add them; go-quicbaas's [RAG guide](https://github.com/automate-the-things/go-quicbaas/blob/main/docs/rag/user.md) shows how.
- For an embedding, a provider configured on the server.
- The permission for each action. The server refuses the others:

| Action | Permission |
|---|---|
| Run a query | `rag:query` |
| List documents | `rag:list_documents` |
| Delete a document | `rag:delete_document` |
| Reindex a document | `rag:ingest` |
| See the providers and the cache statistics | `embedding:list_models` |
| Generate an embedding | `embedding:embed` |
| Choose the default provider, disable a provider, or use **Clear Cache** | `admin:capabilities` |

## First run

1. Open **Embeddings** and check that **Providers** lists at least one provider.
2. Open **RAG**. Under **Documents**, fill in the **Namespace** and press **List** to see what is indexed.
3. Under **Query RAG**, enter the same namespace and a question, then press **Run Query**.

## RAG

### Run a query

1. Under **Query RAG**, fill in **Namespace** and **Query**.
2. Optionally change **Top-K**, the most passages to return, from 1 to 100 (10), and **Min Score**, the lowest score to accept, from 0 to 1 (0.7).
3. Press **Run Query**.

The result shows the number of chunks and tokens, with "truncated" when the context was cut short. The context holds at most 20 passages and about 4000 tokens, whatever **Top-K** says.
**Citations**, when the server returns any, lists each passage's file, lines and score as a percentage, and **Context** shows the assembled text.
**Clear**, offered once there is a result, removes the result and the query text. Queries are not kept: there is no history.

### Work with documents

Under **Documents**, fill in **Namespace** and press **List**.
The table shows the first 100 documents, each with its ID, namespace, the start of its content and its timestamp. The line above it gives the total. There is no control to load the rest, and the search box looks only through the loaded ones.

Both actions below always work in the namespace `default`, whichever namespace is listed, and report success even
when nothing happened. With another namespace listed, they can change or delete the document that has the same ID in `default`.
Use them only when you listed `default`. For another namespace, use another client of the server.

- **Reindex:** press the button named **Reindex document** and its number.
- **Delete:** press the button named **Delete document** and its number. The document is deleted at once, without a confirmation.

"No documents found in this namespace." appears as soon as you type a namespace. It is meaningful only after you press **List**.

### Ingest Document does not store anything

The **Ingest Document** button opens a dialog with **Namespace / Collection**, **Document Content** and a file field.
Its **Ingest** button does not add a document to the namespace, even though a success message appears.
Do not use it; index documents by another client of the server.

## Embeddings

**Refresh** loads the providers and the cache statistics again.

### Manage providers

**Providers** lists each available provider's name, type, model, dimensions and status. The default provider carries a "default" badge.

- **See the details:** click the provider's name. The dialog shows its limits, address, timeout, latency, success and error counts, and the last error if there is one.
- **Make it the default:** press the star button, or **Set as Default** in the details. The default provider has neither.
- **Disable it:** use the switch in the **Enabled** column, or **Disable** in the details. The server then refuses requests to that provider. If it is the default, requests with **Server default** are refused too.

You cannot enable a provider again from this screen yet. The server still reports a disabled provider as "available", so the table does not show that it is disabled, and the switch and the button send "disable" again. To enable it, send `{"enabled": true}` to the server with `PUT /api/v1/embedding/providers/<name>/status`.
The server forgets both the chosen default and the disabled providers when it restarts.
Providers cannot be added, edited or removed on this screen.

### Generate an embedding

Under **Generate Embedding**, fill in **Input Text**, choose a **Provider (optional)** or keep **Server default**, then press **Generate**.
The result shows the first 8 values and how many more there are. When the server sends details with the result, it also shows the dimensions, the provider, the model and whether it came from the cache. The full vector cannot be copied or downloaded here.

### See the cache statistics

**Cache Statistics** shows entries against capacity, hit rate, hits, misses, evictions and, when the server reports it, memory.
The server does not report the capacity and the evictions yet, so both show 0.
**Clear Cache** asks "Clear Cache?". After **Clear** it reports "Cache cleared (… entries).", but it removes nothing today.

## Troubleshooting

| What you see | Meaning | What to do |
|---|---|---|
| "Namespace is required." or "Query text is required." | A field of the query, or the **Namespace** under **Documents** or in the **Ingest Document** dialog, is empty. | Fill it in. |
| "Query failed: …" | The server refused or failed the query. The screen has no separate notice for a server without RAG. | Read the reason in the message. The server needs Ollama for queries, and **Min Score** must be from 0 to 1. |
| "0 chunks" in the result | No passage reached **Min Score**. | Lower **Min Score**; 0 accepts every passage. |
| Passages without text | The documents were stored without their text. | Store them again with the text under the metadata key `content`. |
| "Failed to load documents: …" | The document list could not be read. | Press **List** again. |
| "Delete failed: …" or "Reindex failed: …" | The request failed. | Read the reason in the notification. |
| "No embedding providers registered." | The server reports no available provider. | Configure one on the server. |
| "Failed to load providers: …" | The provider list could not be read. | Press **Refresh**. |
| "Failed to load provider details: …" | The details of one provider could not be read. | Close the dialog and click the name again. |
| "Failed to load cache statistics: …" | The cache statistics could not be read. | Press **Refresh**. |
| "Provider list timed out. Use Refresh to reload." or "Cache statistics timed out. Use Refresh to reload." | No answer within 10 seconds. | Press **Refresh**. |
| "Cache not configured" | The server answered that the embedding service is unavailable. **Clear Cache** is off. | Check the service on the server. |
| "Cache disabled" | The service runs with its cache turned off. | Enable the cache on the server if you need it. |
| "Input text is required." | **Input Text** is empty. | Fill it in. |
| "Generation failed: …" in a notification | The request failed. The panel shows the same reason. | Read the reason. The provider may be disabled, although the table shows it as "available". Try another provider. |
| "Failed: …" after you disable a provider or choose a default | The change was not made, although the switch in the table stays off. A disabled provider cannot become the default. | Read the reason and press **Refresh**, then try again. |
| "Failed to clear cache: …" | The request failed. | Read the reason, then try again. |

A failure in the provider list does not hide the cache statistics, and the reverse.
