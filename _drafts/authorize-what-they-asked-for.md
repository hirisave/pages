---
title: "Authorize what they asked for, not what's in their token"
tags:
  - security
  - go
---

A request asks for customer `123`. The auth check passes. The handler returns customer `123`'s data. Everything looks fine, except the check was about a *different* customer. Here is how that happens, and how to make it impossible.

---

## The setup

A multi-tenant API. A user can belong to several customers, and their login token lists them:

```json
{
  "sub": "user-42",
  "customers": ["456", "789"]
}
```

The client asks for one customer's data:

```
GET /orders?customer_id=123
Authorization: Bearer <token>
```

A policy engine (like [OPA](https://www.openpolicyagent.org)) answers one question: *is this user allowed to see this customer?*

---

## The bug

The middleware that builds the policy input took a shortcut. If the token has customers, it uses **the first one**.

```
 request:  customer_id=123
 token:    customers=[456, 789]

 middleware:  input.customer = token.customers[0]   -> "456"
 policy:      may user-42 see 456?                  -> ✅ yes
 handler:     load orders for query customer_id     -> "123"  ❌
```

The policy checked `456`. The handler served `123`. Two parts of the code read "the customer" from two different places, and nobody noticed because the happy path (a user with one customer, asking for that one) always works.

---

## The fix: one validated value, used everywhere

```
 request customer_id ──> validate shape ──> policy: may user see THIS id?
                                                 │
                                         yes ────┴──── no -> 403
                                          │
                              put validated id in context
                                          │
                              handler reads ONLY from context
```

Three rules:

1. **The policy checks the requested value.** Never a value picked from the token "for convenience".
2. **The handler uses only the validated value.** It never reads the query string again.
3. **No silent fallback.** If the client didn't say which customer, reject. Don't guess from the token.

---

## In code (Go)

Read the parameter strictly. Missing, empty, or **repeated** values are errors:

```go
var errBadCustomer = errors.New("exactly one customer_id is required")

func requestedCustomer(r *http.Request) (string, error) {
    vals := r.URL.Query()["customer_id"]
    if len(vals) != 1 || strings.TrimSpace(vals[0]) == "" {
        return "", errBadCustomer
    }
    return vals[0], nil
}
```

> [!WARNING]
> Why reject repeats? `?customer_id=456&customer_id=123`. `Query().Get()` in Go returns the **first** value. Another layer (a proxy, a different framework, the policy engine) may read the **last**. That gap is the same bug again.

The middleware asks the policy, then stores the result:

```go
type ctxKey struct{}

func Authorize(policy Policy) func(http.Handler) http.Handler {
    return func(next http.Handler) http.Handler {
        return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            id, err := requestedCustomer(r)
            if err != nil {
                http.Error(w, err.Error(), http.StatusBadRequest)
                return
            }
            if !policy.Allowed(r.Context(), tokenFrom(r), id) {
                http.Error(w, "forbidden", http.StatusForbidden)
                return
            }
            ctx := context.WithValue(r.Context(), ctxKey{}, id)
            next.ServeHTTP(w, r.WithContext(ctx))
        })
    }
}

// Handlers call this. There is no other way to get the customer.
func ValidatedCustomer(ctx context.Context) string {
    return ctx.Value(ctxKey{}).(string)
}
```

And the policy stays simple (OPA 1.x Rego):

```rego
package api.authz

default allow := false

allow if input.customer_id in input.token.customers
```

---

## Tests that would have caught it

The original tests all used a user with **one** customer asking for **that** customer. Add the cases that make the two values differ:

| Token customers | Request | Expected |
|---|---|---|
| `[456]` | `customer_id=456` | 200 |
| `[456, 789]` | `customer_id=789` | 200 (not just the first one) |
| `[456, 789]` | `customer_id=123` | **403** |
| `[456]` | *(none)* | **400** |
| `[456]` | `customer_id=` | **400** |
| `[456]` | `customer_id=456&customer_id=123` | **400** |

The third row is the bug. It's one line in a table test.

---

## The takeaway

When "the customer" (or tenant, or account, or project) is read in more than one place, sooner or later two places disagree. Read it **once**, validate it **once**, and pass the validated value down. Everything else is a guess.
