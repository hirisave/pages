---
title: "Long-running operations: designing an async API"
tags:
  - api-design
  - temporal
---

Some requests take minutes, not milliseconds: generating a big report, processing a video, importing a large file. You can't hold an HTTP connection open that long. The usual answer is a **long-running operation** (LRO): accept the request now, do the work in the background, and give the client a way to check on it.

---

## The shape

```
 client                              API                         worker
   |  POST /reports  {...}            |                            |
   |--------------------------------->|  validate, save operation  |
   |  202 Accepted                    |  start background job ---->|
   |  Location: /operations/op-7f3a   |                            |
   |<---------------------------------|                            |  ...working...
   |                                  |                            |
   |  GET /operations/op-7f3a         |                            |
   |--------------------------------->|  status: running           |
   |<---------------------------------|                            |
   |          (wait, poll again)      |                            |
   |  GET /operations/op-7f3a         |                            |
   |--------------------------------->|  status: succeeded ✅      |
   |<---------------------------------|  + link to the report      |
```

Three parts:

1. **`202 Accepted`**, not `200` or `201`. It means "I took your request, it isn't done yet".
2. **An operation resource** with its own ID and URL.
3. **A polling endpoint** that tells the client the current state.

---

## The operation resource

Keep it boring and the same for every kind of work:

```json
{
  "id": "op-7f3a",
  "type": "report.generate",
  "status": "running",
  "resource": "/reports/rpt-91c2",
  "created_at": "2026-12-22T15:34:10Z",
  "updated_at": "2026-12-22T15:35:02Z",
  "error": null
}
```

When it finishes, `status` becomes `succeeded` or `failed`. On failure, `error` says why, in a form the client can act on:

```json
{
  "status": "failed",
  "error": {
    "code": "TOO_MANY_ROWS",
    "message": "The date range has more rows than one report allows."
  }
}
```

States, and the rule that matters most:

```
 pending ──> running ──> succeeded
                    └──> failed
                    (terminal: never changes again)
```

Once an operation reaches `succeeded` or `failed`, it **never changes**. Clients can stop polling and cache the answer.

---

## Decisions worth making on purpose

### Validate before you return 202

Everything you can check quickly (required fields, permissions, "is the date range valid") should fail **synchronously** with a `400` or `403`. A `202` that fails two seconds later for a typo is a worse experience.

### Tell the client how often to poll

```
HTTP/1.1 202 Accepted
Location: /operations/op-7f3a
Retry-After: 5
```

Without `Retry-After`, some client will poll in a tight loop.

### Make retries safe

Networks drop responses. If the client retries the `POST`, you don't want two reports. Accept an **idempotency key**:

```
POST /reports
Idempotency-Key: 6b1e2c8a-...
```

Same key, same operation back. No duplicate work.

### Record failures too

It's tempting to track only the happy path. Record **every** operation, including ones that failed on the first step. When someone asks "what happened to my request at 16:32?", the operation record is the first place you look.

### Decide how long operations live

Keep them long enough to debug (days or weeks), then clean up. Say so in the docs.

---

## How it maps to a workflow engine

If the background work runs in a workflow engine like [Temporal](https://temporal.io), the mapping is natural:

| API | Workflow |
|---|---|
| operation ID | workflow ID (or stored next to it) |
| `pending` / `running` | workflow started / running |
| `succeeded` / `failed` | workflow completed / failed |
| idempotency key | reuse the same workflow ID; the engine rejects duplicates |

Still keep your own operation record in the database. Clients shouldn't need to know a workflow engine exists, and you'll want to change workflows without changing the API.

---

## A gotcha that has nothing to do with LROs

While building one of these, a request failed with a `500`. The cause wasn't the async part at all. The permission check said "allowed" but returned the list of accounts the user can access as `null`, and the code passed that straight into a database query, which crashed.

```
 auth:   allowed = true, accounts = null
 query:  account IN null   -> database error -> 500
```

An empty or missing list should mean **"you can't see anything"** (`403` or `404`), never a crash. Check for it before building the query. The operation record showed the failed request clearly, which is exactly why you record failures too.

---

## Checklist

```
[ ] 202 + Location + Retry-After
[ ] one operation shape for every kind of work
[ ] terminal states never change
[ ] fast validation happens before the 202
[ ] idempotency key on create
[ ] failures recorded, with actionable error codes
[ ] retention period documented
```
