# 角色点击形变

参考仓库保留的 GPT-Niang Windows `gpt-niang-usage/widget.ps1` 中 `Animate-Press`：按下目标为 X=1.05、Y=0.88，松手恢复 1。基线 `5d2deee` 的 Gemini 普通点击只有音效和点击/拖拽分流，没有独立的按压缩放；系统律动的摆锤形变不等于普通点击反馈。

Gemini 在头像单独叠加按压变换：立即压缩，释放后经 WPF 缓动在 220 ms 回到原状，让短点也有反馈。使用头像原有的靠下锚点，不缩放气泡/菜单，不修改角色素材；拖拽仍按原路径处理，暂停或隐藏时还原。系统律动分支仍使用原有抓取/抛掷，未开启监听。

验证：`node --test tests/desktop-ui.test.mjs` 2 项通过；`npm test` 69 项通过，均退出 0。WPF 实控件测试覆盖压缩比例、与姿态变换叠加、释放动画、快速再次按下、停止后恢复、隐藏复位、暂停不形变。本轮并未把控件测试算作实鼠标验收。原始测试输出位于本机 `.test-state/click-squash-tests.txt`。

原始文件副本保存于 `.test-state/click-squash-baseline`，复制后复核 SHA256。需要回退时可 revert 本改动并重启 Gemini 挂件，不必重装 Antigravity 插件。

| 原始文件 | SHA256 |
| --- | --- |
| desktop/ui.ps1 | 24B6E4351FEF25DB21852CD8329D6C5F65A9E0FF85EC525B27BF296D22D14DDF |
| desktop/GeminiNiang.ps1 | 3FD3B9BA7DF195A4A91005396D1AD77F76975B7EE666E39F3B56BA9CE47D1E05 |
| tests/desktop-ui.test.ps1 | CB202F032CBE2231C9CB64CD6A513D38E12432865163703BB5D0BC905ECB3E11 |
| README.md | 1AB30B91FF527C4B465F30D4AC0FB47676FC9E8117324365CFCEDAECC58643A2 |
