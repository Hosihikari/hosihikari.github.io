---
title: Out-of-process plugins
description: "The out-of-process loader: an official RPC bridge using line-delimited JSON-RPC."
---

:::caution
RpcLoader is the official out-of-process loader. It runs plugins in a child process instead of compiling source AOT to IL (FX-0031).
:::

`Hosihikari.PluginLoader.Rpc` drives a child process with line-delimited JSON-RPC 2.0 over stdio. The RPC bridge reads only `pack.command` from `hosihikari.json` and the protocol. Unload means the process exits, taking the child process and its state with it.

## Setup

Pick the HostingShim variant for the server (see [Choosing a carrier](/framework/server/carriers/)); the examples below use LeviLamina:

Extract the LeviLamina carrier archive, `hosihikari-core-<version>.sei`, and `hosihikari-rpc-<version>.sei` into the server root (`tar -xzf <archive>.sei -C <server root>`). With Seiko, `sk add hosihikari-rpc` installs the loader and the plugin manager.

The [RPC templates](/framework/develop/templates/) cover Node.js/TypeScript, Python, and Kotlin/JVM.

The plugin package also declares a dependency on `hosihikari-rpc`. The operator provides the executable: put it on `PATH` or use an absolute path.

## Package layout (Node)

```
plugins/hello-node/
  hosihikari.json
  main.mjs
  hosihikari.mjs   ← copied from the loader package's protocol/node
  hello-node.conf
```

The layout above is the source tree. The parent discovers packages through the generated `manifest.json` envelope, so pack before installing. From the plugin directory, with the `hosihikari-pack` dotnet tool (`dotnet tool install -g Hosihikari.Plugin.Pack`):

```bash
hosihikari-pack pack-plugin . ./hosihikari.json ./dist
```

Copy `dist/hello-node/` into the server as `plugins/hello-node/`, then copy `hosihikari.mjs` from the loader package's `protocol/node`.

```json
{
  "schemaVersion": 1,
  "name": "hello-node",
  "version": "1.0.0",
  "entry": "main.mjs",
  "loader": "rpc",
  "kind": "plugin",
  "apiVersion": 3,
  "dependencies": [{ "name": "hosihikari" }, { "name": "hosihikari-rpc" }],
  "pack": {
    "command": ["node", "./hosihikari.mjs", "./main.mjs"]
  }
}
```

`pack.command` is a JSON array; the working directory is the package directory, and no shell is involved. The 1.x string-encoded form is still accepted, but a plain array is what `migrate` and the templates write.

Copy the protocol definition from the installed loader package:

```bash
cp <server>/plugins/hosihikari-rpc/protocol/node/hosihikari.mjs .
```

## Plugin

```js
import fs from "node:fs";
import path from "node:path";

export default {
  onLoad(ctx) {
    fs.writeFileSync(path.join(ctx.dataDirectory, "loaded.txt"), "loaded");
    ctx.logInfo(`loaded, package ${ctx.packageDirectory}`);
  },

  onEnable(ctx) {
    const greeting = ctx.config("greeting");
    fs.writeFileSync(path.join(ctx.dataDirectory, "enabled.txt"), greeting ?? "");
    ctx.logInfo(`enabled, greeting=${greeting}`);
  },

  onDisable(ctx) {
    return true;
  },

  onUnload(ctx) {},
};
```

Hooks may be async. Return values: `undefined` or `true` allows; `false` or `{ allowed: false, reason }` refuses; a thrown exception is a fault. For a machine-readable refusal, pass the diagnostic shape instead: `{ allowed: false, diagnostic: { code, severity, message } }`, with severity `Info`, `Warning`, or `Error`.

## Context

`ctx` provides:

| Member                                                        | Meaning                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| `name` / `packageDirectory` / `dataDirectory`                 | Plugin name, package directory, data directory.              |
| `config(key)` / `configObject`                                | The layered configuration.                                   |
| `logInfo` / `logWarn` / `logError`                            | Structured logs over the protocol.                           |
| `writeData(file, text)`                                       | Write a file under the data directory.                       |
| `publish(topic, json)`                                        | Publish an event.                                            |
| `subscribe(topic, fn, { sync })`                              | Subscribe; with `sync: true` the publisher waits for an ack. |
| `scheduleOnce(seconds, fn)` / `schedulePeriodic(seconds, fn)` | Timers.                                                      |

Events are asynchronous by default. Disabling closes the gate; subscription callbacks and timers stop, and a refused disable reopens it. Unload ends the child process.

## Logs

stdout carries the protocol; stderr carries text logs. The Node binding redirects `console.log` to stderr; do not write to stdout.

## Protocol definitions

The loader package ships reference protocol definitions:

- `protocol/node/hosihikari.mjs` and `hosihikari.d.ts` (TypeScript declarations)
- `protocol/quickjs/hosihikari.js` (requires `qjs`; JSDoc types)
- `protocol/python/hosihikari.py` and `hosihikari.pyi` (module-level `on_load` and friends; type stubs)
- `protocol/java/hosihikari` (shared by Java and Kotlin; `command` points at `hosihikari.Binding`)

Host requests from the Node and QuickJS bindings time out after 30 seconds; a timed-out request rejects.

The command forms and context APIs are in the [RpcLoader README](https://github.com/HosihikariFramework/RpcLoader/blob/main/README.md).

## Endstone and PATH

The Endstone CLI replaces the child process `PATH` with Python's `sys.path`; if the executable cannot be found, use an absolute path in `pack.command`.

## Protocol

The wire protocol is version 2, and both sides check the number during `hello`; a 1.x definition fails the handshake, so replace the copied definition when the loader moves.

A custom protocol definition implements the same protocol:

- Host → plugin: `hosihikari/hello` (carries `protocolVersion`), `hosihikari/enable`, `hosihikari/disable`, `hosihikari/unload`, `hosihikari/events/deliver`
- Plugin → host: `hosihikari/events/publish`, `hosihikari/events/subscribe`, `hosihikari/events/unsubscribe`, `hosihikari/log`
- Refusal: `{ "allowed": false, "diagnostic": { "code", "severity", "message" } }`; the exception's message and type name travel alongside on the diagnostic, never a stack trace
- Unload: `unload` request → close stdin → wait 5 seconds → kill the process tree.
