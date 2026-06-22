import type { FormattedSection } from '@/types'

const CN_NUMBER_MAP: Record<string, number> = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
  '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
  '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15,
  '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20
}

function parseCnNumber(text: string): number | null {
  for (const key of Object.keys(CN_NUMBER_MAP).sort((a, b) => b.length - a.length)) {
    if (text.startsWith(key)) {
      return CN_NUMBER_MAP[key]
    }
  }
  return null
}

// 轻度文本清洗：统一标点、压缩重复字、修正常见拼写
function polishText(text: string): string {
  let t = text.trim()
  if (!t) return t

  // 压缩连续重复中文字（2次以上重复压缩为1次），如"则则""后后"
  t = t.replace(/([\u4e00-\u9fa5])\1{1,}/g, '$1')

  // 压缩重复的中文词（如"会议会议""规则规则""确认确认"）
  t = t.replace(/([\u4e00-\u9fa5]{2,})\1/g, '$1')

  // 中文词之间多余的单空格去掉，合并为一个词（"审核 状态" → "审核状态"）
  t = t.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1')

  // 压缩重复标点
  t = t.replace(/[，,]{2,}/g, '，')
  t = t.replace(/[。.]{2,}/g, '。')
  t = t.replace(/[；;]{2,}/g, '；')

  // 去除装饰符号（菱形、星号等）
  t = t.replace(/[•●○◉◎▪▫◆◇◈♠♣♥♦✦✧★☆]/g, '')

  return t.trim()
}

function stripItemPrefix(text: string): string {
  let cleaned = text.trim()
  cleaned = cleaned.replace(/^\d+[\.\uff0e、]\s*/, '')
  cleaned = cleaned.replace(/^(一|二|三|四|五|六|七|八|九|十|十一|十二|十三|十四|十五|十六|十七|十八|十九|二十)、\s*/, '')
  cleaned = cleaned.replace(/^[\-\*•●○◉◎★☆▪▫◆◇▲△▼▽▬■□♠♣♥♦]\s*/, '')
  cleaned = cleaned.replace(/^[\u0022\u0027\u2018\u2019\u201C\u201D\u300C\u300D\u300E\u300F\u3010\u3011\uFE3B\uFE3C\u00AB\u00BB\u2039\u203A]\s*/, '')
  return polishText(cleaned)
}

// 判断一行是否看起来像"总结/结论"类的标题（被 LLM 误写为列表项）
function looksLikeConclusionHeading(line: string): string | null {
  const stripped = stripItemPrefix(line)
  const patterns = [
    /^会议结论$/,
    /^会议小结$/,
    /^总结$/,
    /^核心结论$/,
    /^议定事项$/,
    /^主要结论$/,
  ]
  for (const p of patterns) {
    if (p.test(stripped)) {
      return '会议结论'
    }
  }
  return null
}

// 启发式：判断某一行是否像"子主题小标题"
function looksLikeSubheading(line: string, nextLine: string | null): boolean {
  const t = stripItemPrefix(line)
  if (t.length === 0) return false
  if (t.length < 2 || t.length > 16) return false
  // 中文数字/阿拉伯数字开头的行，不是子主题
  if (/^[\d一二三四五六七八九十]+[\.．、]/.test(t)) return false
  if (/^[\-\*•●○◉◎★☆▪▫◆◇▲△▼▽▬■□♠♣♥♦]/.test(t)) return false
  // 结尾不能是句号、问号、感叹号等完整句子结尾
  if (/[。！？!?]$/.test(t)) return false
  // 行内不应包含逗号、句号等长句子特征
  if (/[,，。；;!?！？]/.test(t)) return false
  // 不应以"会议结论/总结"等关键词开头（那些应当是一级标题）
  if (/^(会议结论|会议小结|总结|议定事项|核心结论|主要结论)/.test(t)) return false
  // 下一行验证：下一行应当是一条内容（较长句子或以数字/编号开头）
  if (nextLine) {
    const nt = stripItemPrefix(nextLine)
    if (/^[一二三四五六七八九十]+、/.test(nextLine.trim())) return false
    const looksLikeContent = nt.length >= 5 && /[。，；,;]/.test(nt)
    if (!looksLikeContent) return false
  }
  return true
}

// 判断某条内容是否为"有效列表项"，过滤掉空、仅标点、极短无意义条目
function isValidContentItem(text: string): boolean {
  const t = text.trim()
  if (t.length === 0) return false
  // 仅由标点/符号组成
  if (/^[\p{P}\p{S}\s]+$/u.test(t)) return false
  // 长度过短（1-2字）且不含中文，可能是编号残留
  if (t.length <= 2 && !/[\u4e00-\u9fa5]/.test(t)) return false
  return true
}

export function formatContent(content: string): FormattedSection[] {
  const lines = content.split('\n').map(line => line.trim()).filter(line => line.length > 0)

  // 预处理阶段：把被误写为列表项的"会议结论/总结"提取出来，标记为 heading
  type ParsedLine = { type: 'heading' | 'subheading' | 'item'; content: string; cnNum?: string }
  const parsed: ParsedLine[] = []

  let nextHeadingIndex = 1 // 当前一级标题序号

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const nextLine = i + 1 < lines.length ? lines[i + 1] : null

    const headingMatch = line.match(/^(一|二|三|四|五|六|七|八|九|十|十一|十二|十三|十四|十五|十六|十七|十八|十九|二十)、\s*(.+)$/)

    if (headingMatch) {
      const cnNum = headingMatch[1]
      const contentText = headingMatch[2].trim()
      const numValue = parseCnNumber(cnNum)
      const isRealHeading = numValue !== null && numValue >= nextHeadingIndex

      // 提取标题文本（纯标题，去除可能混入的"。"等）
      let cleanTitle = contentText.replace(/[。！？!?；;]+$/g, '').trim()

      if (isRealHeading || numValue !== null) {
        // 中文数字编号的标题 → 归为 heading
        parsed.push({ type: 'heading', content: cleanTitle, cnNum })
        // 更新下一个期望的标题编号（当前标题编号+1）
        if (numValue !== null) nextHeadingIndex = Math.max(nextHeadingIndex, numValue + 1)
        continue
      } else {
        // 中文数字作为内容行的前缀 → 当作普通内容
        const stripped = stripItemPrefix(line)
        if (isValidContentItem(stripped)) {
          parsed.push({ type: 'item', content: stripped })
        }
        continue
      }
    }

    // 检测"会议结论"被误写为列表项（如 "3. 会议结论" / "会议结论"）
    const conclusionTag = looksLikeConclusionHeading(line)
    if (conclusionTag) {
      parsed.push({ type: 'heading', content: conclusionTag })
      continue
    }

    // 检测子主题小标题
    if (looksLikeSubheading(line, nextLine)) {
      parsed.push({ type: 'subheading', content: stripItemPrefix(line) })
      continue
    }

    // 其他行 → 当作列表项
    const stripped = stripItemPrefix(line)
    if (isValidContentItem(stripped)) {
      parsed.push({ type: 'item', content: stripped })
    }
  }

  // 第二阶段：重组 parsed 为 sections，同时重编号一级标题确保连续
  const cnNumbersArr = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
                       '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十']
  let headingCounter = 0
  const sections: FormattedSection[] = []
  let currentSubheading: string | null = null
  let pendingItems: string[] = []

  const flushItems = () => {
    if (currentSubheading) {
      sections.push({ type: 'subheading', content: currentSubheading })
      if (pendingItems.length > 0) {
        sections.push({ type: 'list', content: '', items: [...pendingItems] })
      }
      currentSubheading = null
      pendingItems = []
    } else if (pendingItems.length > 0) {
      sections.push({ type: 'list', content: '', items: [...pendingItems] })
      pendingItems = []
    }
  }

  for (const p of parsed) {
    if (p.type === 'heading') {
      flushItems()
      const cnIdx = Math.min(headingCounter, cnNumbersArr.length - 1)
      const displayNum = cnNumbersArr[cnIdx] || `${headingCounter + 1}`
      sections.push({ type: 'heading', content: `${displayNum}、${p.content}` })
      headingCounter++
    } else if (p.type === 'subheading') {
      // 切换子主题：先 flush 已有 items
      if (pendingItems.length > 0) {
        // 已有 items 但没有 subheading → 先 flush 为匿名列表
        flushItems()
      }
      currentSubheading = p.content
    } else {
      pendingItems.push(p.content)
    }
  }

  flushItems()
  return sections
}

export function generateFullTitle(title: string): string {
  if (title.endsWith('会议纪要')) {
    return title
  }
  return `${title}会议纪要`
}

export function formatDateTime(dateTime: string): string {
  const date = new Date(dateTime)
  if (isNaN(date.getTime())) {
    const now = new Date()
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

export function generateMarkdown(note: {
  title: string
  meetingTime: string
  meetingTopic: string
  projectName: string
  participants: string
  content: string
}): string {
  const sections = formatContent(note.content)
  let markdown = `# ${generateFullTitle(note.title)}\n\n`
  markdown += `**会议时间**：${formatDateTime(note.meetingTime)}\n\n`
  markdown += `**会议主题**：${note.meetingTopic}\n\n`
  markdown += `**项目名称**：${note.projectName}\n\n`
  markdown += `**参会人员**：${note.participants}\n\n`
  
  for (const section of sections) {
    if (section.type === 'heading') {
      markdown += `## ${section.content}\n\n`
    } else if (section.type === 'subheading') {
      markdown += `**${section.content}**\n\n`
    } else if (section.type === 'list') {
      let listIndex = 1
      for (const item of section.items || []) {
        markdown += `${listIndex}. ${item}\n`
        listIndex++
      }
      markdown += '\n'
    } else {
      markdown += `${section.content}\n\n`
    }
  }
  
  return markdown
}

export function generateHtml(note: {
  title: string
  meetingTime: string
  meetingTopic: string
  projectName: string
  participants: string
  content: string
}): string {
  const sections = formatContent(note.content)
  let html = `<div class="meeting-note">`
  html += `<h1>${generateFullTitle(note.title)}</h1>`
  html += `<div class="meta">`
  html += `<p><strong>会议时间：</strong>${formatDateTime(note.meetingTime)}</p>`
  html += `<p><strong>会议主题：</strong>${note.meetingTopic}</p>`
  html += `<p><strong>项目名称：</strong>${note.projectName}</p>`
  html += `<p><strong>参会人员：</strong>${note.participants}</p>`
  html += `</div>`
  
  for (const section of sections) {
    if (section.type === 'heading') {
      html += `<h2>${section.content}</h2>`
    } else if (section.type === 'subheading') {
      html += `<h3>${section.content}</h3>`
    } else if (section.type === 'list') {
      html += `<ol class="list-decimal list-inside space-y-2">`
      for (const item of section.items || []) {
        html += `<li>${item}</li>`
      }
      html += `</ol>`
    } else {
      html += `<p>${section.content}</p>`
    }
  }
  
  html += `</div>`
  return html
}
