---
title: 发布记录
description: 星光框架、加载器与模板的已发布版本。
---

当前功能线发布于 2026 年 12 月 17 日。

| 组件                                                                                      | 版本   | 分发方式                        |
| ----------------------------------------------------------------------------------------- | ------ | ------------------------------- |
| [PluginAbstractions](https://www.nuget.org/packages/Hosihikari.Plugin.Abstractions/2.0.2) | 2.0.2  | NuGet                           |
| [PluginManager](https://github.com/HosihikariFramework/PluginManager/releases/tag/v2.1.0) | v2.1.0 | Release 归档、NuGet、sei        |
| [HostingShim](https://github.com/HosihikariFramework/HostingShim/releases/tag/v2.1.4)     | v2.1.4 | Release 归档，五个载体目标、sei |
| [C# Loader](https://github.com/HosihikariFramework/CSharpLoader/releases/tag/v2.0.1)      | v2.0.1 | Release 归档、sei               |
| [F# Loader](https://github.com/HosihikariFramework/FSharpLoader/releases/tag/v2.0.1)      | v2.0.1 | Release 归档、sei               |
| [RPC Loader](https://github.com/HosihikariFramework/RpcLoader/releases/tag/v2.0.1)        | v2.0.1 | Release 归档、sei               |
| [Plugin.Build](https://www.nuget.org/packages/Hosihikari.Plugin.Build/1.2.0)              | 1.2.0  | NuGet                           |
| [Testing](https://www.nuget.org/packages/Hosihikari.Testing/1.1.0)                        | 1.1.0  | NuGet                           |
| [插件模板](https://www.nuget.org/packages/Hosihikari.Plugin.Templates/1.1.0)              | 1.1.0  | `dotnet new`                    |

## 2.1.4

- `HostingShim` v2.1.4 修好命令适配器在释放后仍持有插件 handler 委托的问题，停服时插件装载上下文可以回收；同时为 Endstone 增加可取消的 `PlayerInteractEvent`。
- `HostingShim` v2.1.1 与 v2.1.2 把五份附件的 `sei.json` 核心范围统一修到 `[2.1.0,3.0.0)`；v2.1.3 更新投影载荷钉值。入口契约仍为版本 3。

## 2.1.0

- `PluginManager` v2.1.0 加入 `PluginManagerAccessor` 服务，载体组件可以经 `CarrierServices` 解析管理器；另加只读的 `OwnsPluginSet` 与 `PluginsRoot`。入口契约仍为版本 3。
- `HostingShim` v2.1.0 加入自持态 Windows 操作员命令 `hosihikari list|enable|disable|load|unload|reload` 及其 Bedrock 命令适配器与管理组件。自持态 Windows 归档要求核心 `[2.1.0,3.0.0)`。

## 1.3.0

- 生成的 `sei.json` 用 schema 3（FX-0055），索引侧的 `sei/<名称>.json` 仍是 2。装这一线需要 Seiko 0.4 及以上。
- 加载器与载体依赖 `hosihikari [1.3.0,2.0.0)`。加载器 1.2.0 从契约 1.2.0 读共享层名单，配旧核心会在装载时失败，走到解析期才报更晚。
- `Hosihikari.Plugin.Abstractions` 1.2.0 公开 `PluginContractInfo.SharedAssemblyFileNames` 与 `AddSharedAssemblies`；载体把绑定程序集追加进名单，不再扫描 `FrameworkContext`。
- 每个插件包都必须声明 `hosihikari` 依赖，`extraInfo.packageKind` 认 `plugin`、`loader` 或 `carrier`；两者都在装载与打包期拦截。
- `extraInfo.prepack` 在打包期以白名单环境和超时执行；操作员文本完成本地化。
- `Disable` 幂等，待回收的插件仍算依赖者；`Hosihikari.Plugin.Pack` 同时作为 `hosihikari-pack` dotnet 工具发布。
- `HostingShim` v1.2.2 修好 Endstone 的插件移除，载体重载不再报未在场。入口契约版本不变，仍为 1。
- `HostingShim` v1.2.3 把 LeviLamina 载体挪到 `mods/hosihikari/`：LeviLamina 26.60 从 `mods/` 加载模组。核心归档仍在 `plugins/hosihikari/`，核心不在模组目录时垫片回退到那里。装这条线需要 LeviLamina 26.60 或更新。

## 1.2.1

- 每个 HostingShim 发布归档都带根级 `sei.json`；`hosihikari-hosting` 1.2.1 已收录进 [Seiko](/zh/seiko/) 索引，五个附件按载体与 RID 选择。
- 三个载体 bundle —— `hosihikari-hosting-levilamina`、`hosihikari-hosting-endstone` 与 `hosihikari-hosting-selfhosted`（1.0.0）—— 依赖 hosting。声明一个 bundle 会通过依赖带入 hosting，并选中对应载体的附件。
- 自持态 Linux 归档通过 `sei.json` 的 `modes` 给启动器设可执行位。
- 入口契约与插件 API 无变化。

## 1.2.0

- 组件改为 GitHub Release 归档分发，在服务端根目录解压；不再使用 lip。托管核心是 `hosihikari-core-<版本>.zip`，三个加载器是 `hosihikari-csharp-<版本>.zip`、`hosihikari-fsharp-<版本>.zip` 与 `hosihikari-rpc-<版本>.zip`。
- `HostingShim` v1.2.0 增加自持态 Windows 载体：`hosihikari-server.exe` 挂起启动 `bedrock_server.exe`，注入垫片，在服务端 `main` 之前调用它的导出入口。目标为 BDS 1.21.3.01，与自持态 Linux 同一个上限。
- `PluginManager` v1.2.0 与三个加载器发布根级 `sei.json`，进入 [Seiko](/zh/seiko/) 的包索引；核心是 `hosihikari`，加载器是 `hosihikari-csharp`、`hosihikari-fsharp` 与 `hosihikari-rpc`。
- 入口契约保持 1，插件 API 保持版本 2；已有插件继续可用。

## 插件模板 1.0.1

- 包内新增预编译 F# 模板 `hosihikari-plugin-fsharp`；C# 模板仍为 `hosihikari-plugin`。
- 内容目录为 `Hosihikari.Plugin.Templates` 与 `Hosihikari.Plugin.Templates.FSharp`。
- 生成的 F# 插件包会带 `FSharp.Core.dll`；两个模板都不会把共享契约 DLL 放进插件包。

## 1.1.0

1.1.0 功能线只向 1.0 的 API 添加内容；已有插件无需改动。

- `Hosihikari.Plugin.Abstractions` 1.1.0 新增可选的 `IPluginLoaderDiagnostics` 伴随接口。实现它的
  加载器会在 `Load` 之前校验包；报告的问题使该插件被跳过，并进入装载报告。
- `Hosihikari.PluginManager` 1.1.0 新增 `PluginManagerOptions.UnloadVerificationTimeout`（默认 30
  秒）与 `Plugins` / `TryGetPlugin` 状态快照。验证超时按卸载失败记录；槽位保持 `Detached`，不会把
  插件报成已经离场。
- `HostingShim` v1.1.0 依赖 `1.1.*` 的 PluginManager 线。加载器仍为 v1.0.0，可与新核心搭配。
- `Hosihikari.Plugin.Build` 1.0.0 提供 `PackPlugin` MSBuild 目标，打包插件不再需要检出
  PluginManager。多目标项目要带 `-f <tfm>`。
- `Hosihikari.Testing` 1.0.0 提供生命周期测试用的 `PluginTestHost`、驱动真实管理器的
  `PluginManagerHarness`，以及内存服务、事件与调度。

## v1.0.0

- 所有组件统一发布为 v1.0.0。公开命名按 FX-0040：`PluginManager`、`IPluginLoader`（`Id`）、`PluginHandle`、`CarrierServices`、`RegisterLoader`、`ScheduleOnce` / `SchedulePeriodic`。
- 清单字段是 `extraInfo.api_version`、`extraInfo.loader` 与 `extraInfo.manifest_version`；顶层 `type`、`entry`、`version` 保持原名。
- 仓库是 HostingShim、PluginManager、PluginAbstractions、CSharpLoader、FSharpLoader 与 RpcLoader；NuGet 包为 `Hosihikari.Plugin.Abstractions` 与 `Hosihikari.Plugin.Templates`。
- 卸载验证移出管理器锁，并让并发卸载共享同一个进行中的验证任务。
- RPC 绑定改用 `scheduleOnce` / `schedulePeriodic`（Python 为 `schedule_once` / `schedule_periodic`）；打包器子命令为 `pack-loader`。
- HostingShim 与 PluginManager 同步发布；HostingShim 依赖 `1.0.*` 的 PluginManager 线，入口契约版本仍为 1。

## 安装

.NET 包：

```bash
dotnet add package Hosihikari.Plugin.Abstractions --version 2.0.2
dotnet add package Hosihikari.Plugin.Build --version 1.2.0
dotnet add package Hosihikari.Testing --version 1.1.0
dotnet new install Hosihikari.Plugin.Templates::1.1.0
```

服务端组件以解压到服务端根目录的 GitHub Release 归档分发：2.1.x 发布是 `.zip` 归档，FX-0070 起的 `.sei` 归档用 `tar -xzf <归档>.sei -C <服务端根目录>` 解压。见[在 LeviLamina 上安装](/zh/framework/server/install/levilamina/)、[在 Endstone 上安装](/zh/framework/server/install/endstone/)、[自持态 Linux](/zh/framework/server/install/selfhosted/)与[自持态 Windows](/zh/framework/server/install/selfhosted-windows/)。

[Seiko](/zh/seiko/) 的索引也收录了核心与加载器；用 Seiko 装加载器时会一并装核心。

## 兼容

PluginManager v2.1.0 与 HostingShim v2.1.4 使用入口契约版本 3。HostingShim v2.1.4 要求核心 `[2.1.0,3.0.0)`。
插件按 Hosihikari.Plugin.Abstractions `[2.0.1,3.0.0)` 构建，声明 `apiVersion` 3 与清单 `schemaVersion` 1。每个插件清单都必须声明 `hosihikari` 依赖。1.x 的包在载入前拒载，见[从 1.x 迁到 2.0](/zh/framework/migrate/v2/)。
