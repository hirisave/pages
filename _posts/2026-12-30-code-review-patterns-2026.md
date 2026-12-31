---
title: "Six things I kept flagging in code reviews this year"
tags:
  - code-review
  - tips
---

I reviewed a lot of pull requests in 2026. The same few problems kept coming back. None of them are exotic, and all of them are easy to miss when the diff looks clean and CI is green. Here they are, with the fix I usually suggest.

---

## 1. "Just for dev" TLS shortcuts

The PR flips a flag like `NO_VERIFY_TLS=true` so a service can talk to an API with a self-signed or internal certificate.

It works. But now the client will talk to *anyone* who answers on that address, and it will happily send them its API key or token. Dev configs also have a way of being copied into the next environment.

```
 What you think it does           What it actually does
 +--------+      +-----+          +--------+      +----------+
 | client | ---> | API |          | client | ---> | anything |
 +--------+      +-----+          +--------+      +----------+
                                      (token included)
```

**Fix:** keep verification on and trust the right CA instead.

```go
pool, _ := x509.SystemCertPool()
caPEM, err := os.ReadFile("/etc/ssl/internal-ca.pem")
if err != nil {
    return err
}
pool.AppendCertsFromPEM(caPEM)

client := &http.Client{
    Transport: &http.Transport{
        TLSClientConfig: &tls.Config{RootCAs: pool}, // no InsecureSkipVerify
    },
}
```

> [!TIP]
> On a Mac or in a Java app, the same idea applies: add the CA to the trust store. See [Installing CA certs](/posts/installing-cacerts/).

---

## 2. List endpoints that forget who is asking

This one is the most dangerous, because it looks correct.

The handler checks that the caller can see the *parent* (an account, a project, a site). Then it lists the *children* of that parent without any filter on the caller.

```
 GET /sites/42/items

 check: can caller see site 42?   ✅
 query: all items on site 42      ❌  (items of every customer on that site)
```

A shared parent is common: many customers can live on the same site, region, or cluster. The access check passes, and the response leaks everyone's data.

**Fix:** every list query carries the caller's scope, not just the parent ID.

```go
items, err := repo.FindItems(ctx, ItemQuery{
    SiteID:      siteID,
    CustomerIDs: caller.CustomerIDs, // always scoped
})
```

A good habit: make the scope a **required** argument in the repository layer, so an unscoped query does not compile.

---

## 3. Tests that lock in the bug

In both cases above, there was a unit test. It passed. It even asserted the bad behavior:

```go
// The test expects no customer filter. That is the bug, written down.
assert.Nil(t, gotQuery.CustomerIDs)
```

When a test was updated in the same PR as the code, read it as carefully as the code. Ask: *is this asserting what should happen, or just what happens now?*

---

## 4. Breaking an API without saying so

A field changes shape on an existing endpoint:

```json
// before                          // after
{ "key": "abc123" }                { "key": { "value": "abc123", "expires": "2027-01-01" } }
```

The route is still `/v1/...`. The old shape now returns `400`. There is even a test for that `400`. Every existing client breaks on deploy day.

**Fix:** pick one, on purpose:

- **Accept both** shapes for a while, then remove the old one later.
- **Version it**: `/v2/...` for the new shape.
- **Coordinate it**: if the break is fine, write it in the PR and the release notes, and tell the client teams before the merge.

The bug is not the change. The bug is that nobody decided.

---

## 5. Create and delete drifting apart

A PR adds a new field to the **create** request sent to another system. The **delete** request is built somewhere else, and nobody touched it.

```
 create  -> { name, size, limit: 100000 }   ✅ new field
 delete  -> { name, size }                  ❓ does the other side need it?
```

Sometimes the delete side really does need the same field to match or clean up. Sometimes it doesn't. Either way, check it, and add a test for the delete path too.

**Fix:** build both requests from one shared mapper where you can, and test create *and* delete.

---

## 6. Comments that lie

```go
policy := DefaultPollingPolicy(30 * time.Minute) // 10 minutes max
```

Someone changed the number and not the comment. The next person trusts the comment.

**Fix:** delete comments that only repeat the code. If a comment explains *why*, update it in the same commit as the code.

---

## My short checklist

I go through this before I approve:

```
[ ] Security: TLS on? Secrets out of code and logs?
[ ] Scope: does every read and list filter by the caller?
[ ] Tests: do they assert the right behavior, not the current one?
[ ] Contract: did any request or response shape change? Is that on purpose?
[ ] Symmetry: create / update / delete all changed together?
[ ] Comments and docs: still true?
```

None of this needs a fancy tool. It needs ten slow minutes on the parts of the diff that look boring.

Happy new year 🎉
