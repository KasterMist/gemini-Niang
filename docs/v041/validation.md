# v0.4.1：自定义宿主路径与跟随回归

日期：2026-12-01（Asia/Shanghai）。基线 55b0e0f。用户要求继续既有 Gemini-Niang/Antigravity 工作，维持“不打开系统播放监听”的限制。

## 修复对象与实现

原桌面脚本虽然有 `HostExecutablePath`，但 WinExe/启动器没有传递入口，安装器也不保存它；正常启动始终使用默认安装位置。因此非默认位置的 Antigravity 无法按用户配置跟随。

- 新增 `desktop/host-path.ps1`：显式参数优先，其次本机 config.json 的 hostExecutablePath，最后默认位置。只接受绝对 Antigravity.exe 路径，不扫描或启动配置的程序；缺失文件不重定向到其他同名进程，继续沿用精确进程路径匹配。
- 安装器校验显式路径存在后保存；未传参数时不删除已有选择，未知配置键保留，原配置备份。CLI 的 agy.exe 路径与桌面宿主路径完全分开。
- Start-GeminiNiang.ps1 → `--host-executable` → 进程内 PowerShell 参数完整传递；临时覆盖不写偏好/配置。路径参数使用 Windows 转义，覆盖空格、中文和状态目录末尾反斜杠。
- CheckOnly 结果增加选择来源和有效路径，显式 UTF-8 输出；常规生产 runtime 只报告来源，不写完整自定义路径。完整路径仅在隔离 TestMode 的 testHostExecutablePath 提供给自动测试。
- 包、lockfile、插件、MCP 版本统一为 0.4.1，安装器从 package.json 获取版本；发布器对 0.4.1+ 必须包含 host-path.ps1。

## 本轮命令和实际结果

| 命令 | 结果 |
| --- | --- |
| `desktop/GeminiNiang.ps1 -CheckOnly`（通过 powershell.exe） | 退出0；默认真实桌面程序路径存在，当前无可跟随窗口；不启动模型、不启用采集 |
| `node --test tests/host-path.test.mjs` | 修正编码/测试规范化后3项通过；加入跨平台版本检查后本文件共4项 |
| `node --test tests/host-lifecycle.test.mjs` | 1项通过；实际隔离窗口与原生挂件 HWND，7个生命周期状态转换 |
| `Install-GeminiNiang.ps1 -CheckOnly`（通过 powershell.exe） | 官方 CLI 1.5.18 对当前插件 strict validate 成功、退出0；无注册修改 |
| `npm test` | 68/68、退出0，原始输出见 test-output.txt；包含原有合成节拍测试，不开启真实音频采集 |

最终提交后的包、CI 与本机部署结果独立记录于同目录的 delivery.json，不将未完成步骤提前写成成功。

## 最终提交、部署与交付

- 功能提交：`5449a79c5480d7e33076620998a96350116b8710`；提交后再次执行全量测试，68/68、退出0。此时发布回归实际打包/解压的是 v0.4.1，不是上一版 HEAD。
- 本机 `Install-GeminiNiang.ps1 -HostExecutablePath <本机实际Antigravity.exe> -RegisterPlugin -ManualCopyFallback -StartWidget` 最终退出0。官方 CLI 1.5.18 严格校验通过，但安装阶段再次因目标目录被进程占用而 rename 失败；采用项目已有、显式启用的 local-directory fallback 后启用成功。原始输出仅保留在本机 `.test-state/v041-install-output.txt`，不发布带个人目录的日志。
- 正式 plugin list 显示 `gemini-niang (enabled, 0.4.1)`；11个插件文件与当前源码逐一 SHA256 一致。安装器保留原 config 和 plugin-backup 时间戳副本；个人 preferences 字节不变，未增加音频偏好。
- 原生 GUI 进程 v0.4.1、非 TestMode、hostPathSource=config、PerMonitorV2=true、DPI144、系统律动关闭、合成律动关闭、本地音乐停止。当前宿主无可跟随的可见窗口，挂件按跟随模式隐藏；没有为了截图打开用户聊天。生产 runtime 的测试路径字段为空。
- [Gemini CI](https://github.com/KasterMist/gemini-Niang/actions/runs/46670347927) 中 Windows/Linux job 均成功；CI 的最终整体状态与产物信息见 delivery.json。上游 macOS 流程不在该结论内。
- 源码 ZIP：`D:\Project\gemini-Niang-release-v0.4.1\gemini-niang-v0.4.1-windows-source.zip`，51,732,149字节、432个文件。SHA256：`E68B35572FDC5EFE018182B2DF709FA9CDA4D7722554394EEE3582ACACB79DB9`。同目录校验文件、逐文件 manifest 和最终 ZIP 已重新读取核对；包含新的路径模块与回归源码。
- 已打开的 Antigravity 聊天可能仍持有上一版 MCP 进程；需要重新加载或新建聊天才加载更新。没有把插件文件已复制等同于本轮真实模型对话联调成功。

## 新增测试覆盖与证据界限

- 路径选择：显式覆盖/配置/默认、损坏旧 JSON 的临时覆盖、相对路径/驱动器相对路径/错误程序名/非字符串/空值拒绝、文件移动后不误跟随。
- 安装器：使用明确标记的假 CLI，只模拟 version 和 plugin validate，未执行真实安装；CheckOnly 不改配置、路径持久化、其他键保留、重装不丢失路径、缺失文件拒绝且原配置不变。原备份与恢复到额外副本的字节一致。
- 原生启动：带中文/空格的状态目录、末尾分隔符，显式 B 路径启动；正常重启重新读取保存的 A 路径；两次真实 WinExe 均退出并移除自身 runtime，配置字节不变。
- 跟随：编译自仓库测试源码的独立 Antigravity.exe **fixture**，位于临时目录，没有账户/网络/音频。真实创建窗口并验证正常跟随、最小化隐藏、恢复、2×2 加载隐藏、恢复、显式隐藏、恢复及退出隐藏。没有控制用户 Antigravity 的窗口，也没有冒充它完成真实聊天或多屏验证。
- 所有新测试状态均在独立临时目录。fixture 自动超时关闭，测试结束请求自身退出；不对真实 Antigravity 进程发送关闭/终止。

## 发现的问题和恢复过程

1. apply_patch 首次匹配带 BOM 的首行失败，没有应用部分改动；检查 git status 后改用内部行匹配和断言式字节编辑，保留既有 UTF-8 BOM。
2. 第一次路径测试将 Windows 8.3 临时目录与 .NET 展开的长路径按字符串直接比较，导致3项断言失败；fixture 根目录先 realpath 后恢复一致。这不是宿主选错的证据。
3. 随后中文显式路径的 CheckOnly 标准输出为本机旧编码；生产预检明确输出 UTF-8，修复后中文原样可解析。
4. 第一次生命周期 fixture 设为不显示任务栏，WinForms 为其分配了隐藏 owner，而真实宿主匹配器正确拒绝 owned window，导致超时。将 fixture 纠正为独立顶层窗口后全状态通过；没有放宽生产匹配规则去迁就测试。

## 备份与回退

修改前10份原始源码/清单已复制到 `.test-state/v041-baseline/` 并重新读取核对，SHA256见 baseline-hashes.json。新增文件在 Git 中单独追踪；没有修改原始角色图集或音频素材。

源码恢复使用 `git revert <本轮功能提交>`，不使用 reset --hard。已安装版本如需回退，先“停用Gemini娘.cmd”，从旧提交/已保留 v0.4.0 包的独立目录运行 Gemini 安装器；按需恢复安装器自动保留的本机 config/plugin 备份。不得把测试 fixture 或它的假 CLI 复制进正式配置。

## 仍未完成的实测

不打开真实系统播放监听；不测试麦克风；不发模型消息。实体双屏、实际移动角色的真实鼠标抛掷仍待条件，不能将本轮 fixture/合成测试计入这些验收。非默认真实安装目录的整个 Antigravity 产品未迁移，非默认路径链路由上述隔离进程验证，正式安装使用本机实际路径。
