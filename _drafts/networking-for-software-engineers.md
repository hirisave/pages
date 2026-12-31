---
title: "Networking for software engineers: VLANs, BGP and VRFs in plain English"
tags:
  - networking
  - tips
---

This year I wrote code that configures networks, without ever being a network engineer. These are the words I had to learn first, explained the way I wish someone had explained them to me.

---

## Two layers are enough to start

Networks are described in layers. As an app developer you mostly care about two:

```
 Layer 3  (IP)        "Which network, and how do I get there?"  routers
 Layer 2  (Ethernet)  "Which box on this wire?"                 switches
```

- **Layer 2** moves frames between devices on the same local network, using **MAC addresses** (a hardware ID like `3c:22:fb:12:34:56`).
- **Layer 3** moves packets *between* networks, using **IP addresses** (like `10.0.1.5`).

A **subnet** is a range of IPs that live on the same local network. `10.0.1.0/24` means "the first 24 bits are the network", so `10.0.1.0` to `10.0.1.255`. A `/30` has just 4 addresses, 2 usable: perfect for a link between exactly two routers.

---

## VLAN: many networks on one cable

A **VLAN** (virtual LAN) splits one physical network into separate ones. Each frame gets a small **tag** with a number from 1 to 4094.

```
            one physical cable
 [switch] =========================== [switch]
            VLAN 100: customer A
            VLAN 200: customer B      (they can't see each other)
```

It's like several conversations on one phone line, each with its own channel number.

**QinQ** puts a second tag outside the first: an outer tag for "which customer", inner tag for "which of that customer's networks". Providers use it to carry many customers' VLANs without clashing.

```
 [ outer tag 300 | inner tag 100 | data ]
   provider's      customer's
```

A **sub-interface** is how a router uses VLANs: one physical port, many logical ports, one per VLAN tag (`eth0.100`, `eth0.200`). Each one can have its own IP.

---

## Routing and BGP: how networks learn about each other

A **router** keeps a **routing table**: "to reach `10.0.2.0/24`, send it to that neighbor".

You *could* type every route by hand (static routes). Between organizations, nobody does. They use **BGP** (Border Gateway Protocol): routers tell each other which networks they can reach.

```
 [router A]  <---- BGP session ---->  [router B]
   "I can reach 10.0.1.0/24"            "I can reach 192.168.5.0/24"
```

Words you'll see:

| Term | Meaning |
|---|---|
| **ASN** | Autonomous System Number. An ID for "one organization's network". Each side of a BGP session has one. |
| **Neighbor / peer** | The router on the other end of the session. |
| **Prefix** | A network being advertised, like `10.0.1.0/24`. |
| **Prefix limit** | "Drop the session if the peer sends more than N prefixes." A safety net against a peer accidentally sending the whole internet. |
| **Keepalive / hold timer** | "I'll ping every X seconds; if I hear nothing for Y seconds, the session is down." |

> [!TIP]
> When an API asks for BGP settings, it usually wants: your ASN, the peer's ASN, the two IPs on the link (often a `/30`), and maybe a shared password.

---

## VRF: one router, many separate routing tables

A **VRF** (Virtual Routing and Forwarding) gives one router *several* independent routing tables. Each customer gets their own.

```
            +--------------- one router ---------------+
            |  VRF "cust-a"   10.0.0.0/8  -> ...         |
 cust A --->|                                           |
            |  VRF "cust-b"   10.0.0.0/8  -> ...         |
 cust B --->|                                           |
            +-------------------------------------------+
```

Both customers use `10.0.0.0/8`, and nothing clashes, because the tables never mix. A VRF is to routing what a VLAN is to switching.

---

## Route distinguisher and route target

When VRFs span many routers (a provider's whole network), two more labels appear. They confuse everyone at first.

- **Route distinguisher (RD)** makes routes *unique*. Customer A's `10.0.0.0/8` and customer B's `10.0.0.0/8` become different by prefixing an ID: `65000:1:10.0.0.0/8` vs `65000:2:10.0.0.0/8`.
- **Route target (RT)** decides *who gets* a route. A VRF **exports** its routes with an RT, and other VRFs **import** routes with matching RTs.

```
 VRF A  -- export RT 65000:100 -->  network  -- import RT 65000:100 -->  VRF A (other site)
```

Short version: **RD = "this route is unique", RT = "this route goes to those VRFs".** Sharing RTs between two VRFs is how you connect them on purpose ("route leaking").

This setup across a provider's backbone is called an **L3VPN** (Layer 3 VPN), and it usually runs on **MPLS**, a fast way of forwarding packets by short labels instead of full IP lookups.

---

## Putting it together

A customer connecting their office to a cloud provider, end to end:

```
 office router                provider network                    cloud
 +-----------+  VLAN 100   +------------------------+  VLAN 200  +---------+
 |  ASN 65010 | ---------> | port.100 -> VRF cust-a | ---------> | cloud   |
 |  10.1.0/24 |  BGP over  |   RD/RT keep it apart  |  BGP over  | gateway |
 +-----------+   a /30     +------------------------+   a /30    +---------+
```

1. A **port** on the provider's router, split into **sub-interfaces** by **VLAN** tag.
2. Each sub-interface is put into the customer's **VRF**.
3. **BGP** sessions on each side exchange routes.
4. **RD/RT** keep this customer's routes separate across the provider's network.

---

## The ones that tripped me up

- A **VLAN ID** is local to a link. VLAN 100 on one port has nothing to do with VLAN 100 on another router.
- A **VRF name** is local to a router. The **RT** is what ties sites together.
- "Port", "interface", and "sub-interface" are often used loosely. Ask which one is meant.
- BGP failing is often boring: wrong ASN, wrong neighbor IP, or a mismatched `/30`.

If you write software that touches networks, learning these ten words saves hours of confused meetings. It did for me.
