# 会议纪要助手

一个基于 Vue 3 + TypeScript 的会议纪要生成工具，支持 AI 智能整理、校对，并可导出为 PDF 和 Word 格式。

## ✨ 功能特性

- 📝 **会议信息录入**：填写会议标题、时间、主题、项目名称、参会人员和内容
- 🤖 **AI 智能整理**：使用 LLM 自动整理会议内容，生成结构化纪要
- ✨ **AI 校对**：智能校对会议内容，提升文档质量
- 👁️ **实时预览**：整理后即时预览会议纪要效果
- 📤 **多格式导出**：支持导出为 PDF 和 Word (.docx) 格式
- 📱 **响应式设计**：适配桌面端和移动端

## 🛠️ 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 前端框架 | Vue | 3.4+ |
| 语言 | TypeScript | 5.3+ |
| 构建工具 | Vite | 5.1+ |
| 样式框架 | Tailwind CSS | 3.4+ |
| 图标库 | Lucide Vue Next | 1.0+ |
| PDF 导出 | jsPDF + html2canvas | - |
| Word 导出 | docxtemplater + PizZip | - |
| LLM 模型 | DeepSeek-V3 | - |

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
npm install
```

### 配置环境变量

在项目根目录创建 `.env` 文件，配置 LLM API 密钥：

```env
VITE_LLM_API_KEY=your_api_key_here
VITE_LLM_API_URL=https://api.siliconflow.cn/v1/chat/completions
```

> **提示**：API 密钥可从 [SiliconFlow](https://siliconflow.cn) 获取

### 开发模式

```bash
npm run dev
```

### 生产构建

```bash
npm run build
```

### 预览构建结果

```bash
npm run preview
```

## 📁 项目结构

```
src/
├── components/          # 组件目录
│   ├── FormInput.vue    # 表单输入组件（会议信息录入）
│   ├── PreviewPanel.vue # 预览面板组件（纪要展示与编辑）
│   └── ProofreadModal.vue # 校对弹窗组件
├── types/               # TypeScript 类型定义
│   └── index.ts         # MeetingNote、ProofreadResult 等类型
├── utils/               # 工具函数
│   ├── exporter.ts      # 导出工具（PDF/Word）
│   ├── formatter.ts     # 内容格式化工具
│   ├── llm.ts           # LLM 调用工具（整理/校对）
│   └── proofreader.ts   # 校对工具
├── App.vue              # 主应用组件
├── main.ts              # 应用入口
└── style.css            # 全局样式
```

## 📖 使用说明

1. **填写会议信息**：在表单中填写会议标题、时间、主题、项目名称和参会人员
2. **输入会议内容**：粘贴或输入原始会议记录内容
3. **AI 整理**：点击「AI整理」按钮，系统使用 DeepSeek-V3 模型自动整理内容，生成结构化会议纪要
4. **预览与编辑**：在预览页面查看整理效果，支持手动编辑内容
5. **AI 校对**：点击「AI校对」按钮对内容进行智能校对，修正错别字和语法错误
6. **导出文件**：点击「导出Word」或「导出PDF」下载会议纪要文件

## 🗺️ 功能流程

```
会议信息录入 → AI智能整理 → 实时预览编辑 → AI校对 → 导出PDF/Word
     ↑                                              |
     └────────────────── 重新整理 ←─────────────────┘
```

## ⚙️ API 配置说明

### 默认配置

- **API 服务**：SiliconFlow
- **模型**：deepseek-ai/DeepSeek-V3
- **超时时间**：120秒
- **最大重试次数**：3次

### 自定义配置

如需更换 LLM 服务，修改 `.env` 文件中的 `VITE_LLM_API_URL`，并确保 API 格式兼容 OpenAI 接口规范。


