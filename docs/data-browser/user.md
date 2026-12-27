# Data browser: user guide

> **Status: NORMATIVE** · Scope: quicbaas-console · Last verified: 2026-12-27
> Conflicts with this document are defects. Fix them here first.

Four screens, in the **Data** section of the sidebar, read and change stored data.

| Screen | Address | Use it to |
|---|---|---|
| KV Store | `#/kv` | list, write, edit and delete JSON values by key |
| Vectors | `#/vectors` | create and delete vector namespaces |
| Time-Series | `#/timeseries` | write, query, chart and delete metrics, and set their retention |
| Objects | `#/objects` | upload, download and delete files |

## Before you start

- Use a browser for these screens. The desktop application does not carry their functions, so there they show an error instead of data.
- Sign in ([sign-in](../sign-in/user.md)). The server decides what you may read and change; a refusal appears as an error on the screen.
- Paging, sorting and searching in tables are described in the [console guide](../console-shell/user.md).

## First run

1. Open **KV Store** and press **Put Key**.
2. Enter `greeting` in **Key** and `"hello"` in **Value (JSON)**, then press **Store**.
3. The key appears in the table, with its value under **Preview**.

## KV Store

Keys are grouped by entity type. **Entity type** starts as `default`; type another one and leave the field to load its keys.
An empty field means `default`. Wait until the new keys are listed before you edit or delete: if they cannot be loaded, the old keys stay on the screen, but **Edit** and **Delete** act on the new entity type. The search box, **Filter by key…**, matches the key and the value.
The **Preview** column shows the first 80 characters of the value.
"No keys for entity type …" below an error does not mean that there are none.

- **Store a value:** press **Put Key**, fill in **Key** and **Value (JSON)**, then press **Store**. Storing under an existing key replaces its value without a warning.
- **See a whole value:** press the eye button (**View** and the key name).
- **Change a value:** press the pencil button (**Edit** and the key name), change **Value (JSON)**, then press **Save**. The key itself cannot be changed.
- **Delete a key:** press the bin button (**Delete** and the key name), then **Delete** in the "Delete Key?" dialog. This cannot be undone.

A value must be valid JSON, so plain text needs quotation marks: `"hello"`.
The screen rounds whole numbers above 9007199254740991, also when you only edit another part of the value. Store such a number as text, in quotation marks.

## Vectors

**Namespaces** lists each namespace with its vector count, dimension and distance metric.

- **Create a namespace:** press **New Namespace**, fill in **Namespace Name**, **Dimension** (768 unless you change it) and **Distance Metric** (`cosine`, `euclidean` or `dot_product`), then press **Create**.
- **Search:** does not work today. **Similarity Search** sends your text, but the server needs a vector, so it refuses every search with "query_vector is required". Search with another client that sends the vector.
- **Delete a namespace:** press its bin button, then **Delete** in the "Delete Namespace?" dialog. All its vectors go with it, and this cannot be undone.

The screen has no control to add, view or delete a single vector.
"No results." under **Similarity Search** does not mean that nothing matches. "No namespaces found." below an error or below "Vector database is not enabled on this node." does not mean that there are none.

## Time-Series

### Query a metric

1. Pick a name under **Metrics**, or type it in **Metric**.
2. Set the range with **1h**, **24h** or **7d**, or with **Start (local time)** and **End (local time)**. The range starts as the last hour. Its end is the start of the minute in which you opened the screen or pressed a range button, and it does not move. To include a point that you have just written, set **End** to a later time, or press the button again in the next minute.
3. Optionally fill in **Tag filter** as `host=web-01,region=eu`, and choose an **Aggregation** and an **Interval**. The aggregation `percentile` adds a **Percentile (0-100)** field, which starts at 95.
4. Press **Query**.

The chart button beside a metric's name runs the query for that metric with the settings already in the panel.

The answer is a chart with a table of points, a chart alone for grouped results, or a single aggregated number.
The title of a single number follows the **Metric** and **Aggregation** fields, also when you change them after the answer. Press **Query** again after a change.
**Download CSV** saves every point of the answer, also those that the table's search or paging hides; it is not offered for results that are only grouped on the chart.

### Write a point

Press **Write Point**, fill in **Metric Name** and **Value**, and optionally **Tags (JSON object, optional)**, then press **Write**.

Leave **Timestamp (ISO 8601)** untouched to use the time at which you opened the dialog, even if the field looks empty.
A time you pick there is sent without a time zone, unlike the query range, so the server refuses it (#16). Clear the field to use the time at which you press **Write**.

### Set retention

Select a metric from the list, or type the full name of a listed metric in **Metric**. **Retention** then shows its policy, or "No policy set".
If an error appears there before you press **Save**, the policy could not be read: do not save then, or you may replace a policy you cannot see. To read it again, select another metric and then this one. After saving, wait for the result before you select another metric.
Fill in **Duration** in hours or days, and optionally **Resolution (seconds, optional)** and **Downsample aggregation**, then press **Save**.
The screen can replace a policy but has no control to remove one.

### Delete a metric

Press the bin button beside the metric, then **Delete** in the "Delete Series?" dialog. The screen sends no time range, and the server deletes points only between a start and an end time. The points therefore stay, although "Series "…" deleted." appears.
To delete points, use the server's command line: `quicbaas ts delete` with `--metric`, `--start` and `--end`. It does not ask for confirmation.

## Objects

- **Find objects:** type the start of a key in **Filter by key prefix (e.g. uploads/)…** and leave the field to ask the server again. **Search objects...** searches only the objects already listed. **Refresh** loads the list again.
- **Upload:** press **Upload** and choose a **File**. **Object Key** takes the file's name if it is empty; if you then choose another file, it keeps the first name, so correct it. Press **Upload** in the dialog. The screen does not warn you when the key is already in the list.
- **Download:** press the download button. The file is saved under the last part of its key.
- **Copy the address:** press the copy button (**Copy URL for** and the key). The address carries no sign-in, so it opens only for a client that the server accepts.
- **Delete:** press the bin button, then **Delete** in the "Delete Object?" dialog. This cannot be undone.

## Troubleshooting

| What you see | Meaning | What to do |
|---|---|---|
| "Vector database is not enabled on this node." | The server runs without vectors. **New Namespace** and **Search** are off. | Start the server with `QUICBAAS_VECTOR_ENABLED=true`. The server must also be built with vectors: go-quicbaas's `make build` includes them unless `WITH_VECTOR=0` is set. The `--with-vector` that the message names is not an option of that build. |
| "Time series storage is not enabled on this node." | The server runs without time series. **Write Point**, **Query** and **Retention** are off. | Set `QUICBAAS_TIMESERIES_ENABLED=true`, or `timeseries.enabled: true` in the server's configuration. |
| "Object storage is not enabled on this node." | The server runs without object storage. **Upload** is off. | Set `QUICBAAS_OBJECTSTORAGE_ENABLED=true`, or `object_storage.enabled: true` in the server's configuration. |
| "Failed to load keys: …", "Failed to load objects: …", or an error in the list of namespaces or metrics | The list could not be read. | Read the reason in the message, then press **Retry**. |
| "Value must be valid JSON." | The KV value is not JSON. | Correct it; text needs quotation marks. |
| "Tag filter "…" must be key=value." | A part of the tag filter has no `=`, or nothing before it. | Write each tag as `key=value`, separated by commas. |
| "Tags must be valid JSON object, …" | The tags of a written point are not JSON. | Write them as `{"host":"web-01"}`. This differs from the query's tag filter. |
| "No data points found for the given criteria." | The query worked and matched nothing. | Widen the range or remove the tag filter. |
| "Copy failed — check clipboard permissions." | The browser refused access to the clipboard. | Allow it for this site. |

An error in a dialog that creates or changes data stays there and keeps what you typed. An error while deleting or downloading, or from the server while saving retention, appears as a short notification.
The key, object and metric lists show at most the first 100 entries, with no control to load more and no sign when more exist. For objects, a longer key prefix reaches the others. A metric that is not listed can be queried by typing its name, but not deleted or given a retention policy.
