---
title: "One cron job, many pods: scheduled work with Temporal"
tags:
  - temporal
  - go
  - kubernetes
---

Your app runs as three pods, and you need one job to run once a day. If every pod starts its own timer, the job runs three times. Here is how a Temporal schedule fixes that, and the small things to get right.

---

## The problem

The obvious way is a timer inside the app:

```go
c := cron.New()
c.AddFunc("0 0 * * *", expireOldKeys)
c.Start()
```

That works on your laptop. In Kubernetes, every replica runs the same code:

```
 00:00 UTC
 +-------+   +-------+   +-------+
 | pod A |   | pod B |   | pod C |
 +---+---+   +---+---+   +---+---+
     |           |           |
     v           v           v
 expireOldKeys expireOldKeys expireOldKeys   <- 3 runs, 3x emails, races
```

Common fixes are a Kubernetes `CronJob`, leader election, or a database lock. If you already use [Temporal](https://temporal.io), there is a simpler one.

---

## The idea: one schedule, shared by everyone

A **Temporal schedule** lives on the Temporal server, not in your pod. It has an **ID**. If every pod asks for the schedule with the *same* ID, there is still only one schedule.

```
 startup
 pod A --\
 pod B ---+--> "ensure schedule 'daily-key-expiry' exists" --> Temporal server
 pod C --/                                                      |
                                                                | 00:00 UTC
                                                                v
                                         one workflow run, picked up by
                                         any free worker (A, B, or C)
```

The pods are just **workers**. The server decides *when*. A worker decides nothing; it picks up the run.

---

## The code (Go SDK)

Run this once at startup, in every pod:

```go
func ensureSchedule(ctx context.Context, c client.Client, cronExpr string) error {
    const id = "daily-key-expiry"
    h := c.ScheduleClient().GetHandle(ctx, id)

    // Let ops turn it off without a code change.
    if cronExpr == "disabled" {
        err := h.Delete(ctx)
        var notFound *serviceerror.NotFound
        if err != nil && !errors.As(err, &notFound) {
            return err
        }
        return nil
    }

    spec := client.ScheduleSpec{
        CronExpressions: []string{cronExpr}, // e.g. "0 0 * * *"
        TimeZoneName:    "UTC",
    }

    _, err := c.ScheduleClient().Create(ctx, client.ScheduleOptions{
        ID:   id,
        Spec: spec,
        Action: &client.ScheduleWorkflowAction{
            ID:        "key-expiry",
            Workflow:  ExpireKeysWorkflow,
            TaskQueue: "default",
        },
        Overlap: enums.SCHEDULE_OVERLAP_POLICY_SKIP,
    })
    if !errors.Is(err, temporal.ErrScheduleAlreadyRunning) {
        return err // nil on success
    }

    // Another pod already created it. Make sure it has the current spec.
    return h.Update(ctx, client.ScheduleUpdateOptions{
        DoUpdate: func(in client.ScheduleUpdateInput) (*client.ScheduleUpdate, error) {
            in.Description.Schedule.Spec = &spec
            return &client.ScheduleUpdate{Schedule: &in.Description.Schedule}, nil
        },
    })
}
```

The cron string comes from config, like an env var `KEY_EXPIRY_CRON`, so you can change it without a release.

---

## Four things to get right

### 1. Same ID everywhere

The schedule ID is the whole trick. Never put the pod name or a random value in it.

### 2. Overlap policy: SKIP

If yesterday's run is still going when the next one is due, what should happen?

```
 SKIP        -> don't start a new run (good default for cleanup jobs)
 BUFFER_ONE  -> queue one run for after the current one
 ALLOW_ALL   -> run in parallel (rarely what you want)
```

`SKIP` means one run at a time, always.

### 3. Lock each item, not just the job

One run at a time does not stop *other* workflows from touching the same record. If an API request updates a key while the daily job is expiring it, you get a race.

Take a small per-item lock (or use the same lock your other workflows use) before changing each record. And make the job **idempotent**: running it twice should do no harm.

### 4. Keep the config the same on every pod

Every pod updates the shared schedule at startup. If pods disagree on the cron string, **the last pod to start wins**.

```
 rolling deploy:
 old pod (cron "0 0 * * *") starts  -> schedule = midnight
 new pod (cron "0 6 * * *") starts  -> schedule = 6 AM
 old pod restarts later             -> schedule = midnight again 😬
```

Set the value in one place (one ConfigMap or one Helm value) for the whole deployment.

---

## Checking it

With the Temporal CLI:

```bash
# Is there exactly one?
temporal schedule list

# Spec, next run times, recent runs
temporal schedule describe --schedule-id daily-key-expiry

# Run it now, to test
temporal schedule trigger --schedule-id daily-key-expiry
```

> [!NOTE]
> Cron times are in **UTC** unless you set `TimeZoneName`. "Midnight" is probably not midnight where you live.

---

## When not to use this

If you don't run Temporal already, a Kubernetes `CronJob` is the simpler choice for a single job. A schedule shines when the work is already a workflow: you get retries, history, and a UI for free.

Happy scheduling 👋
