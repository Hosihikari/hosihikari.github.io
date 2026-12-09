---
title: Hosihikari Projection
description: Projects carrier and Bedrock Dedicated Server APIs into managed .NET bindings.
template: splash
hero:
  title: Native APIs, projected into managed .NET
  tagline: Carrier and Bedrock Dedicated Server surfaces become managed bindings, generated from a versioned IR and checked against a coverage contract.
  image:
    html: |
      <div class="mascot-stage mascot-stage--trimmed">
        <span class="mascot-glow" aria-hidden="true"></span>
        <span class="mascot-star mascot-star--one" aria-hidden="true"></span>
        <span class="mascot-star mascot-star--two" aria-hidden="true"></span>
        <span class="mascot-star mascot-star--three" aria-hidden="true"></span>
        <img class="mascot-art" src="/mascot-projection.webp" alt="Hosi Hikari" width="720" height="996" loading="eager" decoding="async" fetchpriority="high">
        <span class="mascot-credit">Hosi Hikari · art by 紫芈</span>
      </div>
  actions:
    - text: GitHub
      link: https://github.com/HosihikariProjection
      icon: external
      variant: primary
---

Hosihikari Projection turns native carrier and Bedrock Dedicated Server APIs into managed .NET types. It is an independent context, developed alongside the framework.

## What it provides

- Managed binding assemblies for the carriers and for Bedrock Dedicated Server: `Hosihikari.Binding.LeviLamina.Interop`, `Hosihikari.Binding.Endstone.Interop`, and `Hosihikari.Binding.Bedrock.Interop`.
- The BDS MCAPI projection used by self-hosted servers.
- `BindingGenerator`, the generator behind those assemblies.

## Where to look

- [Hosihikari Projection organization](https://github.com/HosihikariProjection)
- [BindingIr](https://github.com/HosihikariProjection/BindingIr)
- [BindingAbi](https://github.com/HosihikariProjection/BindingAbi)
- [Capabilities](https://github.com/HosihikariProjection/Capabilities)
