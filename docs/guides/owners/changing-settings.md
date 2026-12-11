---
title: Changing settings
description: Change a server setting safely - draft it, check it, publish it, publish several together, and go back.
sidebar:
  order: 3
---

# Changing settings

Every setting lives in **Config**: tax rules, zones, spawn points, character rules, the whitelist, the join queue,
and the settings of any module you install. They all work the same way:

**Draft → Check → Publish → (Go back if needed)**

Players only ever see published settings, so you can take your time with a draft.

## Change a setting

1. Open **Config** and pick an area (for example **Economy › Tax rules**). **Search settings** finds one by name.
2. Pick the entry, such as **Sales**. Areas with one entry, like **Character rules**, open straight away.
   **Add a new entry** starts a new one (a new tax rule, a new zone).
3. Change the fields. Each one says what it does. Money is in dollars, percentages in percent, and things like a
   treasury or a role are picked from a list. A field you've changed shows what it was ("was 8%").
4. Press **Save draft**. The server checks it and tells you in words if something is wrong. Players still see
   nothing.
5. Open **Review & publish**. It lists each change ("Tax rate 8% → 10%"). Write a reason and press **Publish
   draft**. It goes live for everyone at once.

Changed your mind? **Undo changes** goes back to the saved draft, and **Discard draft** throws it away.

You only see the areas your role allows: Tax rules need `economy.ledger.taxes.publish`, Zones need
`world.spatial.zones.publish`, and so on.

## Publish several together

Some changes only make sense together, like moving a zone and the spawn points inside it. Publishing them one at a
time would leave players with a half-finished change in between.

1. Save each change as a draft.
2. Go back to the **Config** page. With two or more drafts waiting, it shows **Publish together**.
3. Every waiting draft is listed with what it changes. Leave out any that aren't ready (**Included** / **Left out**).
4. Write one reason and press **Publish N together**.

They are checked together, as if the others were already live, and go live at the same moment. If one of them
can't, **none** of them go live and the message says which one stopped it. Up to 20 drafts per set.

## Go back to an earlier version

Every entry keeps its whole history.

1. Open the entry and the **History** tab. You see each version, who published it, when, and why. The live one is
   marked.
2. Press **Go back to this version** on the one you want, and give a reason.

This publishes a new version equal to the old one, so the history is never rewritten and you can always see what
happened. A set published together is rolled back one entry at a time.

## Tax rules

A tax rule shows one sentence saying what it does, for example "**5%** of every payment under “Wages” to characters
goes to **State treasury**". Tax is taken automatically from every matching payment; nothing else needs to change.

## Drawing zones and spawn points

Zones and spawn points can be drawn in the world instead of typed: see
[Zones and spawn points](/guides/owners/zones-and-spawn-points/).

Full details: [Control Plane Reference](/reference/control-plane/#config) and
[Config Reference](/reference/config/).
