---
title: "Safari vs localhost: fixing the Temporal codec server"
tags:
  - temporal
  - mac
---

The Temporal Web UI could show my decoded workflow data in Chrome and Firefox, but Safari showed nothing useful. HTTPS alone didn't fix it. Here is what was going on, and the small local proxy that fixed it.

---

## Background: what a codec server does

If your workflows encrypt their payloads (inputs, outputs, errors), the Temporal UI only sees gibberish. A **codec server** is a small HTTP service that decrypts payloads for viewing. The important part: **your browser** calls it, not the Temporal server.

```
 browser (Temporal UI page)
    |  1. load workflow history  ------------------->  Temporal (cloud or server)
    |  <------------------------  encrypted payloads
    |
    |  2. POST /decode  -------------------------->  codec server on your machine
    |  <------------------------  readable JSON          http://localhost:8090
```

So step 2 is a cross-origin request from a web page to `localhost`. That's where browsers start to differ.

---

## Why Safari refused

Two separate problems:

**1. Mixed content.** The UI page was served over `https://`. The codec server was plain `http://localhost`. An HTTPS page calling an HTTP URL is "mixed content". Chrome and Firefox make an exception for `localhost`. Safari did not, so it blocked the call.

**2. CORS.** Because the UI and the codec server are on different origins, the browser first sends an `OPTIONS` **preflight** request: "may this page POST to you, with these headers?" The codec server has to answer with the right `Access-Control-*` headers. Safari is stricter here than the others.

```
 Safari:  https page  --x-->  http://localhost:8090   (mixed content: blocked)
 Safari:  https page  --->  https://localhost:28443   OPTIONS? -> needs CORS answer
```

> [!TIP]
> Safari's Web Inspector console shows the exact reason a request was blocked. Check it before changing anything.

---

## The fix: a tiny HTTPS proxy in front

Rather than change the codec server, I put [Caddy](https://caddyserver.com) in front of it. Caddy adds HTTPS and answers the CORS preflight; everything else is forwarded.

```
 Safari ──https──> Caddy :28443 ──http──> codec server :8090
                   (TLS + CORS)
```

### 1. A certificate Safari trusts

A self-signed certificate isn't enough; Safari has to *trust* it. [mkcert](https://github.com/FiloSottile/mkcert) creates a local certificate authority and adds it to the macOS keychain:

```bash
brew install mkcert
mkcert -install    # asks for your password once
mkdir -p certs
mkcert -cert-file certs/localhost.pem -key-file certs/localhost-key.pem localhost 127.0.0.1
```

### 2. The Caddyfile

```text
localhost:8443 {
    tls /certs/localhost.pem /certs/localhost-key.pem

    header {
        Access-Control-Allow-Origin "https://cloud.temporal.io"
        Access-Control-Allow-Methods "POST, OPTIONS"
        Access-Control-Allow-Headers "content-type, x-namespace, authorization"
        Access-Control-Allow-Credentials "true"
    }

    @preflight method OPTIONS
    respond @preflight 204

    reverse_proxy host.docker.internal:8090
}
```

Set `Access-Control-Allow-Origin` to the **exact** origin of the UI you use (for a local Temporal server, something like `http://localhost:8233`). Don't use `*` if the UI sends credentials.

### 3. Run it

```bash
docker run -d --name codec-proxy -p 28443:8443 \
  -v "$PWD/Caddyfile:/etc/caddy/Caddyfile" \
  -v "$PWD/certs:/certs" \
  caddy
```

### 4. Check it from the terminal

```bash
curl -i -X OPTIONS https://localhost:28443/decode \
  -H "Origin: https://cloud.temporal.io" \
  -H "Access-Control-Request-Method: POST"
# expect: 204 with the Access-Control-* headers
```

Then in the Temporal UI, set **Data Encoder** to `https://localhost:28443`.

---

## One more thing: the path

My codec server picked its decryption key by **namespace in the URL path**: `/<namespace>/decode`. Plain `/decode` returned `404`, which looked like the proxy was broken. It wasn't. The UI setting needed the namespace too:

```
 https://localhost:28443/my-namespace
```

Since Caddy forwards every path, one proxy serves all namespaces.

---

## Bonus: the CLI uses the same endpoint

The Temporal CLI can decode through the same proxy, which is handy for scripts:

```bash
temporal workflow show -w <workflow-id> \
  --namespace my-namespace \
  --codec-endpoint https://localhost:28443/my-namespace
```

---

## Summary

| Problem | Fix |
|---|---|
| HTTPS page calling `http://localhost` | Serve the codec over HTTPS |
| Self-signed cert not trusted | `mkcert -install` |
| CORS preflight not answered | Proxy answers `OPTIONS` with the right headers |
| `404` on `/decode` | Include the namespace in the endpoint path |

Chrome being lenient hid all four. Safari being strict found them.
