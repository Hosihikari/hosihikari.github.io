---
title: 进程外插件
description: 进程外加载器：官方 RPC 桥，使用行分隔 JSON-RPC。
---

:::caution
RpcLoader 是官方进程外加载器：插件在子进程中运行，不把源码 AOT 为 IL（FX-0031）。
:::

`Hosihikari.PluginLoader.Rpc` 用行分隔 JSON-RPC 2.0 over stdio 驱动子进程。RPC 桥只认 `hosihikari.json` 里的 `pack.command` 与协议。插件可以用任何语言写。卸载就是让子进程退出，子进程与它持有的状态一起消失。

## 准备

按服务端选 HostingShim 变体（见[选择载体](/zh/framework/server/carriers/)）；下面以 LeviLamina 为例：

把 LeviLamina 载体归档、`hosihikari-core-<版本>.sei` 与 `hosihikari-rpc-<版本>.sei` 解压到服务端根目录（`tar -xzf <归档>.sei -C <服务端根目录>`）。用 Seiko 时，`sk add hosihikari-rpc` 会连同插件管理器一起装好。

[RPC 模板](/zh/framework/develop/templates/)覆盖 Node.js/TypeScript、Python 与 Kotlin/JVM。

插件包还要声明对 `hosihikari-rpc` 的依赖。可执行文件由运维提供：放在 `PATH` 上或用绝对路径。

## 包结构（Node）

```
plugins/hello-node/
  hosihikari.json
  main.mjs
  hosihikari.mjs   ← 从加载器包的 protocol/node 拷来
  hello-node.conf
```

上面的结构是源码树。父级靠打包器生成的 `manifest.json` 信封发现包，所以安装前先打包。在插件目录里、装好 `hosihikari-pack` 工具（`dotnet tool install -g Hosihikari.Plugin.Pack`）后：

```bash
hosihikari-pack pack-plugin . ./hosihikari.json ./dist
```

再把 `dist/hello-node/` 复制到服务端 `plugins/hello-node/`，并从加载器包的 `protocol/node` 复制 `hosihikari.mjs`。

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

`pack.command` 是 JSON 数组；工作目录是包目录，不经 shell。1.x 编码成字符串的写法也收，但 `migrate` 与模板写出的是普通数组。

绑定从安装好的加载器包里取：

```bash
cp <服务端>/plugins/hosihikari-rpc/protocol/node/hosihikari.mjs .
```

## 插件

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

钩子可以 async。返回值：`undefined` 或 `true` 允许；`false` 或 `{ allowed: false, reason }` 拒绝；抛异常是故障。要机器可读的拒绝，就改传诊断形状：`{ allowed: false, diagnostic: { code, severity, message } }`，severity 取 `Info`、`Warning` 或 `Error`。

## 上下文

`ctx` 提供：

| 成员                                                          | 说明                                  |
| ------------------------------------------------------------- | ------------------------------------- |
| `name` / `packageDirectory` / `dataDirectory`                 | 插件名、包目录、数据目录              |
| `config(key)` / `configObject`                                | 分层后的配置                          |
| `logInfo` / `logWarn` / `logError`                            | 结构化日志（走协议）                  |
| `writeData(file, text)`                                       | 在数据目录下写文件                    |
| `publish(topic, json)`                                        | 发布事件                              |
| `subscribe(topic, fn, { sync })`                              | 订阅事件；`sync: true` 时发布方等 ack |
| `scheduleOnce(seconds, fn)` / `schedulePeriodic(seconds, fn)` | 定时器                                |

事件默认异步。停用会关闭闸门，订阅回调与定时器停止投递；拒绝停用则恢复。卸载会结束子进程。

## 日志

stdout 只走协议；stderr 是文本日志。Node 绑定把 `console.log` 改道 stderr，插件不要往 stdout 写东西。

## 绑定

加载器包里带参考绑定：

- `protocol/node/hosihikari.mjs` 与 `hosihikari.d.ts`（TypeScript 声明）
- `protocol/quickjs/hosihikari.js`（需要 `qjs`；JSDoc 类型）
- `protocol/python/hosihikari.py` 与 `hosihikari.pyi`（模块级 `on_load` 等；类型存根）
- `protocol/java/hosihikari`（Java 与 Kotlin 共用；`command` 指向 `hosihikari.Binding`）

Node 与 QuickJS 发往宿主的请求 30 秒超时；超时的请求会被拒绝。

各绑定的命令写法与上下文 API 见 [RpcLoader 的 README](https://github.com/HosihikariFramework/RpcLoader/blob/main/README.zh_hans.md)。

## Endstone 的 PATH

Endstone CLI 会把子进程的 `PATH` 换成 Python 的 `sys.path`；找不到可执行文件时，把 `pack.command` 里的可执行文件改成绝对路径。

## 协议

线协议是版本 2，双方在 `hello` 里核对这个数字；1.x 的定义过不了握手，加载器一升级就要换掉拷来的定义。

自定义绑定按同一份协议实现：

- 宿主 → 插件：`hosihikari/hello`（带 `protocolVersion`）、`hosihikari/enable`、`hosihikari/disable`、`hosihikari/unload`、`hosihikari/events/deliver`
- 插件 → 宿主：`hosihikari/events/publish`、`hosihikari/events/subscribe`、`hosihikari/events/unsubscribe`、`hosihikari/log`
- 拒绝：`{ "allowed": false, "diagnostic": { "code", "severity", "message" } }`；异常的消息与类型名随诊断一起过线，不带堆栈
- 卸载：`unload` 请求 → 关 stdin → 等 5 秒 → 杀进程树。
