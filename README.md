# <img src="zy.ico" alt="" width="64" height="64"> 会议纪要助手

把零散的会议记录整理成可编辑、可导出的纪要。先录入会议信息与原始记录，再用 AI 整理和校对，确认内容后导出 Word 或 PDF。

## 功能特性

- **录入信息**：填写会议标题、时间、主题、项目和参会人员，粘贴或输入原始记录。
- **AI 整理与校对**：将原始记录整理成结构化纪要，对整理后的内容进行校对。
- **预览与编辑**：查看纪要版式，手动修改内容后再导出。
- **导出文件**：支持 Word（`.docx`）和 PDF，可在桌面或移动浏览器中使用。

## 快速开始

需要 Node.js 18 或以上版本及 npm。在仓库根目录安装依赖并启动。

```bash
npm ci
npm run dev
```

打开 [http://localhost:5173/minutes/](http://localhost:5173/minutes/)。若 Vite 使用了其他端口，以终端显示的地址为准，访问路径仍是 `/minutes/`。

## AI 配置

在本地根目录创建 `.env.local`。默认使用硅基流动的 OpenAI 兼容接口，模型为 `deepseek-ai/DeepSeek-V3`。

```dotenv
VITE_LLM_API_URL=https://api.siliconflow.cn/v1/chat/completions
VITE_LLM_API_KEY=
```

在本地填写你自己的 API Key。使用 AI 整理或校对时，浏览器会把对应正文发给配置的模型服务。当前实现直接从前端请求模型，`VITE_` 变量会进入浏览器端代码。请勿把带有真实 API Key 的前端构建产物公开部署。

## 使用流程

1. 填写会议基本信息并粘贴原始记录。
2. 点击「AI 整理」，在预览中核对和修改纪要。
3. 按需使用「AI 校对」，确认最终文本。
4. 导出 Word 或 PDF。

## 构建与预览

```bash
npm run build
npm run preview
```

构建成功后，产物位于 `dist/`，静态部署时应保留 `/minutes/` 路径前缀。当前版本缺少 Vite 环境变量的 TypeScript 类型声明，`npm run build` 会在 `import.meta.env` 类型检查处失败。开发模式可单独启动。

## 项目结构

项目使用 Vue 3、TypeScript、Vite 和 Tailwind CSS。PDF 导出使用 jsPDF 与 html2canvas，Word 导出使用 docxtemplater 与 PizZip。

| 路径 | 用途 |
| --- | --- |
| [src/components/](src/components) | 会议信息表单、预览和校对界面 |
| [src/utils/llm.ts](src/utils/llm.ts) | 模型请求、内容整理与校对 |
| [src/utils/exporter.ts](src/utils/exporter.ts) | PDF 和 Word 导出 |
| [vite.config.ts](vite.config.ts) | 构建配置与访问路径 |
