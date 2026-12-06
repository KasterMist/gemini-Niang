# 实机验收：2026-12-06

## 实际结果

- Windows 重新枚举到一个活动显示器。没有连接或模拟另一台显示器，不算实体双屏验收。
- 在独立 `.test-state/qa-dec06-preview` 启动 native WinExe，使用 `-TestMode -NoRefresh -SyntheticRhythmTest -AutoCloseSeconds 180`。运行快照显示 `rhythmSynthetic=true`、`soundOn=false`、`capturesSystemAudio=false`。正常请求退出此隔离预览，不重装正式版本。
- 尝试使用自动化捕获的主舞台区域拖拽，工具返回 `unknown screenshotId screenshot-0`；没有产生预览 MouseUp 记录，不能判定实际抛掷通过。
- 本轮未再发送模型消息。前一轮真实 CLI Stop→事件落盘已过，本版 App 实际气泡尚未验证。保持本机正式提醒偏好，不开启音频监听。
- 新增测试模式硬保护：即使停止合成模式，测试版也拒绝开启真实采集；隔离预览只在捕获后的 WPF MouseUp 记录释放状态及速度，不记录桌面截图、光标坐标或音频。合成测试仍不是实体输入替代品。
- 本地执行 `npm test`：69 项通过，退出码 0。`git diff --check` 通过。基线 ce956f9 的原件备份在忽略的 `.test-state/qa-dec06-baseline`；`git revert` 本轮提交可还原，不需动正式偏好。

## 剩余手动核对

1. **鼠标抛掷**：在最新仓库双击 `预览摆锤（不监听）.cmd`，按住角色，快速水平拖动并放手；可先等角色稳定，向离屏幕边缘更远的一侧抛。观察松手后是否继续运动、反弹。可查看 `%LOCALAPPDATA%\GeminiNiang\preview-rhythm\preview-release.json`：以本次时间戳为准，确认 `hadMouseCapture`、`released` 为 true，且 `capturesSystemAudio` 为 false。水平速度单位 DIP/s；明显的抛掷应超过约 120 DIP/s 并且现场看见松手后的继续运动，不能仅凭速度数值通过。约两分钟自动退出；焦点在挂件时 Esc 停止。
2. **混合 DPI 双屏**：需要两台实际显示器、Windows 扩展模式及不同缩放比例。普通桌面模式分别双向拖拽检查大小、位置、菜单可点击；在两屏各重启一次，核对位置恢复。窗口跟随模式另将 Antigravity 主窗口双向移动，检查位置与最小化/恢复。测试不需要音频。
3. **App 气泡**：在 Antigravity 可见时，临时开启 Gemini 娘菜单「回答结束提醒」，在无项目新聊天发一条短测试消息。回复后检查角色是否切到开心、气泡是否显示「任务已完成」，随后恢复原提醒设置。不要把 CLI 实测、隔离 fixture 或肉眼未见的事件落盘报告成 App 气泡通过。

真实系统音频采集按用户已有要求不测试。

## 本机 Antigravity App 安装复核

- Antigravity App 2.38.0.0，官方 CLI 1.5.21。运行 `scripts/Install-GeminiNiang.ps1 -AgyPath <本机CLI> -HostExecutablePath <本机App> -RegisterPlugin -ManualCopyFallback -StartWidget`，退出 0。
- 官方 strict 校验通过。直接安装因原插件目录占用而不能重命名；安装器备份后使用现有的本地插件目录回退，再用官方 CLI 启用。官方列表确认 `gemini-niang (enabled, 0.4.1)`、1 个 MCP 服务与 1 个 Stop hook；11 个已安装文件的 SHA256 与源码一致。
- 还原本机 App 窗口后，正式挂件的运行快照确认已附着该窗口并可见，非 TestMode，系统律动关闭。该观察证明窗口跟随，不代表 App 的真实完成气泡已经通过。
- 偏好文件 SHA256 更新前后相同，回答结束提醒仍关闭；这次未发送模型消息。未改 Codex、计划任务或开机自启。回退时可使用安装器保留的 config.json 时间戳备份和同轮 plugin-backup；方法见 [部署验收](validation.md)。
