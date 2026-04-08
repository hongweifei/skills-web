# skills-web

基于 Tauri 2.x 的 skills CLI 桌面管理程序，方便管理 npx skills 命令安装的 agent skills。

> English version: [README-en.md](README-en.md)

## 功能特性

- **浏览 Skills**: 搜索和发现可用的 agent skills
- **已安装列表**: 查看本地已安装的 skills，显示安装路径
- **安装/卸载**: 一键安装或卸载 skills
- **检查更新**: 检查已安装 skills 是否有更新
- **批量更新**: 一键更新所有已安装的 skills

## 技术栈

- **后端**: Rust + Tauri 2.x (支持 Windows、macOS、Linux)
- **前端**: TypeScript + Vite (纯 HTML/CSS，无框架)
- **设计**: Vercel Geist 风格

## 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run tauri dev

# 构建
npm run tauri build
```

## 平台支持

- Windows: 使用 `npx.cmd` 调用 npx
- macOS/Linux: 使用 `npx` 通过 `sh -c` 调用

## 项目结构

```
skills-web/
├── src/                    # 前端源码
│   ├── main.ts            # TypeScript 逻辑
│   └── styles.css         # 样式
├── src-tauri/             # Rust 后端
│   ├── src/lib.rs         # 命令实现
│   └── Cargo.toml         # Rust 依赖
├── index.html             # 入口 HTML
└── package.json           # npm 配置
```

## 快捷键

- `Ctrl+K` / `Cmd+K`: 聚焦搜索框
- `Enter`: 执行搜索
- `Esc`: 清空搜索

## License

MIT
