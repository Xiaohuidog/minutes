# 会议纪要助手 - 技术架构文档

## 1. 技术栈

| 分类 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 框架 | Vue | 3.4+ | 前端框架 |
| 语言 | TypeScript | 5.0+ | 类型安全 |
| 样式 | Tailwind CSS | 3.4+ | CSS框架 |
| 图标 | Lucide Vue | 0.2+ | 图标库 |
| PDF导出 | html2canvas + jspdf | - | PDF生成 |
| Word导出 | docxtemplater | 3.40+ | Word文档生成 |

## 2. 项目结构

```
src/
├── components/           # 组件目录
│   ├── FormInput.vue     # 表单输入组件
│   ├── PreviewPanel.vue  # 预览面板组件
│   └── Toolbar.vue       # 工具栏组件
├── utils/               # 工具函数
│   ├── formatter.ts      # 内容格式化工具
│   ├── proofreader.ts    # 校对工具
│   └── exporter.ts       # 导出工具
├── types/               # 类型定义
│   └── index.ts          # 类型声明
├── App.vue              # 主应用组件
├── main.ts              # 入口文件
└── style.css            # 全局样式
```

## 3. 组件职责

### 3.1 FormInput.vue
- 收集会议基本信息（标题、时间、主题、项目、参会人员）
- 收集会议内容
- 表单验证

### 3.2 PreviewPanel.vue
- 展示格式化后的会议纪要
- 支持编辑模式
- 实时更新预览

### 3.3 Toolbar.vue
- 提供操作按钮（预览、校对、导出）
- 状态管理

## 4. 核心功能实现

### 4.1 内容格式化
- 将用户输入的文本按段落分割
- 识别标题（以"一、"、"二、"等开头）
- 识别列表项（以"1."、"2."等开头）

### 4.2 校对功能
- 简单的错别字检测（基于预设词库）
- 语法建议

### 4.3 导出功能
- PDF：使用html2canvas将DOM转为图片，再用jspdf生成PDF
- Word：使用docxtemplater填充模板

## 5. 状态管理

使用Vue Composition API进行状态管理：

```typescript
interface MeetingState {
  title: string;
  meetingTime: string;
  meetingTopic: string;
  projectName: string;
  participants: string;
  content: string;
  formattedContent: string;
  isPreview: boolean;
  proofreadResult: ProofreadResult | null;
}
```

## 6. 构建与部署

- 开发：`npm run dev`
- 构建：`npm run build`
- 输出目录：`dist/`