# 我的世界：地下城（1 代）网页存档编辑器

100% 本地浏览器运行的《我的世界：地下城》（Minecraft Dungeons 1）存档编辑器。所有解析、修改与重编码均在浏览器本地完成，不会向任何服务器上传存档。

**在线使用**：https://bp00qd-sudo.github.io/mcd-save-editor/

## 快速使用（无需安装任何环境）

直接打开完整 **`dist/`** 目录内的 **`dist/index.html`** 即可离线使用（或使用 `npm start` / `npm run preview` 等本地静态服务器访问）。

> **请保留完整的 `dist/` 目录！** 虽然 JS 与 CSS 已通过 `vite-plugin-singlefile` 内联进 `dist/index.html`，但装备、附魔、货币与页面插图仍通过相对路径（`./items/*.webp`、`./enchants/*.webp`、`./currencies/*.webp`、`./assets/*.webp`）读取。仅单独复制 `dist/index.html` 可以运行编辑功能，但图标会回退为占位图标。
>
> `dist/` 已不再提交至 git 仓库，可通过本地执行 `npm run build` 生成，或从 GitHub Actions 的 `Deploy GitHub Pages` 工作流产物（`mcd-save-editor-dist`）下载。

### 支持的存档格式
- **PC 端加密存档（`.dat`）**：`D001\x00\x00\x00\x00` 文件头 + AES-256-ECB + 零字节填充（自动识别并原样导出）
  - 常见路径：`%HOMEPATH%\Saved Games\Mojang Studios\Dungeons\<ID>\Characters\`
- **iOS / UE4 明文存档（`.sav`）**：紧凑 UTF-8 JSON + 换行符（自动识别并原样导出，保留 `missionStatesMap` 等全部字段，并支持一键**转为 `.dat`**）
  - 常见路径：`Saved/SaveGames/Character*.sav`（请勿选择 `GlobalSave.sav`，编辑器会自动识别并提示）
- **明文 `.json`**：兼容 UTF-8 / BOM / UTF-16LE / UTF-16BE 及主机端尾部冗余数据剥离
- **保留未知字段**：编辑与重编码完整保留未识别字段与显式 `null` 值

> **修改前请先备份原始存档！**

## 主要功能
- **角色概览**：等级/经验同步换算、加权战力计算、附魔点统计（拆分背包与储物箱消耗）、绿宝石/黄金/自定义货币管理、难度与威胁等级设置、快捷预设（带撤销）
- **装备背包与详情编辑**：6 个已装备槽位展示、按分类/稀有度/镀金/中英文名称或 ID 搜索排序、新增/复制/删除装备、战力滑块与精确 float 编辑、镀金（`netheriteEnchant`）自动重算附魔点数、3×3 附魔槽位与槽位扩充、单件 JSON 编辑
- **关卡进度**：兼容 `Difficulty_1~3` 与旧版难度格式、大小写不敏感关卡键、DLC / 隐藏关卡筛选与批量解锁
- **外观收集**：兼容 `{ id, type }[]` 与 `string[]` 格式及披风/皮肤/宠物管理
- **原始 JSON**：实时语法错误定位、校验报告、格式化、复制、下载与应用修改
- **中英文图鉴数据**：内置 278 件装备/法器、136 种附魔（含中文说明与槽位）、49 个关卡、192 项外观

## 本地开发与构建

需要 Node.js 22.18+（原生支持直接运行 TypeScript 测试，无需额外 flags）：

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 类型检查（覆盖 src/、vite.config.ts 与 tests/）
npm run typecheck

# 打包离线静态产物（输出完整 dist/ 目录）
npm run build

# 运行单元测试（纯 Node.js 原生测试运行器，自动运行 tests/*.ts）
npm test
```

> 注：`tests/real-save-and-spec.test.ts` 中针对外部样本存档（`Blank.dat`、iOS `Character*.sav`、`GlobalSave.sav`）的 3 条本地回归测试在缺少本地样本文件时会自动跳过，不影响其余测试通过；如需跑完整样本验证，可通过环境变量 `MCD_BLANK_DAT_PATH`、`MCD_IOS_CHAR_SAV_PATH`、`MCD_IOS_GLOBAL_SAV_PATH` 指定本地路径。

### CI 与自动部署
- **`.github/workflows/ci.yml`**：在分支推送与针对 `main` 的 PR 上自动执行 `npm ci`、`npm run typecheck`、`npm test` 与 `npm run build`
- **`.github/workflows/pages.yml`**：推送至 `main` 时运行检查、测试与构建，自动部署 GitHub Pages 并上传 `mcd-save-editor-dist` 离线包产物

## 免费在线托管方式（无需结算账号）

因为打包产物 `dist/` 是纯静态目录（JS/CSS 已内联进 `index.html`，图标资源按相对路径引用同目录下的子文件夹），你可以直接免费托管到任意静态网站平台：

- **Cloudflare Pages**：直接上传完整 `dist/` 目录即可
- **Netlify Drop**：将完整 `dist/` 文件夹拖入网页即可生成公网地址
- **GitHub Pages**：推送至 `main` 后由 `.github/workflows/pages.yml` 自动构建并部署
- **Vercel**：导入项目，Build Command 设为 `npm run build`，Output Directory 设为 `dist`

项目内也保留了零依赖的 `server.js`（监听 `PORT`，默认 `8080`，支持 gzip 与安全响应头），如需部署到支持 Node.js 的平台，直接执行 `npm start` 即可。

## 目录结构

```text
mcd-save-editor/
├── .github/workflows/
│   ├── ci.yml               # PR 与分支推送 CI（typecheck / test / build）
│   └── pages.yml            # GitHub Pages 自动部署与离线包产物上传
├── dist/                    # 构建产物（未纳入 git，由 npm run build 或 CI 生成）
├── docs/save-format-spec.md # 存档二进制格式、加密与数学公式说明
├── public/                  # 静态 WebP 图标与插图（构建时原样复制到 dist/）
├── scripts/                 # 资源抓取辅助脚本
├── src/
│   ├── assets/              # 本地图标路径映射表
│   ├── core/                # 纯 TS AES-256-ECB、编解码、战力/附魔公式、不可变编辑与校验
│   ├── data/                # 中英文装备/附魔/关卡/外观/货币图鉴
│   ├── components/          # 页面与弹窗组件
│   ├── icons/               # 自定义内联 SVG 图标
│   ├── styles/              # Vanilla CSS 设计令牌与响应式样式
│   └── App.tsx              # 主应用与状态历史（撤销/重做）
├── tests/                   # 原生 Node.js 单元测试（npm test）
├── server.js                # 可选零依赖静态 HTTP 服务器（npm start）
├── tsconfig.json            # 前端源码（src/）TypeScript 配置
├── tsconfig.node.json       # 构建配置与测试（vite.config.ts、tests/）TypeScript 配置
└── vite.config.ts           # Vite + vite-plugin-singlefile 配置
```
