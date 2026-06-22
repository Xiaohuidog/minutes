const API_KEY = (import.meta.env.VITE_LLM_API_KEY as string) || ''
const API_URL = (import.meta.env.VITE_LLM_API_URL as string) || 'https://api.siliconflow.cn/v1/chat/completions'

async function fetchWithTimeout(url: string, options: RequestInit, timeout = 120000): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)
  try {
    console.log('[LLM] 发起请求 ->', url)
    const t0 = Date.now()
    const response = await fetch(url, { ...options, signal: controller.signal })
    clearTimeout(timeoutId)
    console.log(`[LLM] 收到响应 status=${response.status} 耗时=${((Date.now() - t0) / 1000).toFixed(1)}s`)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('请求超时，请重试')
    }
    throw error
  }
}

const MAX_RETRIES = 3
const RETRY_DELAY_BASE = 1000

async function fetchWithRetry(url: string, options: RequestInit, timeout = 120000, retries = MAX_RETRIES): Promise<Response> {
  let lastError: Error | undefined
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`[LLM] 第 ${attempt} 次请求 (共 ${retries} 次)`)
      const response = await fetchWithTimeout(url, options, timeout)
      
      if (response.ok) {
        return response
      }
      
      const status = response.status
      if (status >= 500 || status === 429) {
        console.log(`[LLM] 服务器错误 ${status}，准备重试...`)
        if (attempt < retries) {
          await sleep(RETRY_DELAY_BASE * Math.pow(2, attempt - 1))
          continue
        }
      }
      
      return response
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      console.log(`[LLM] 请求失败 (尝试 ${attempt}/${retries}): ${lastError.message}`)
      
      if (attempt < retries) {
        const delay = RETRY_DELAY_BASE * Math.pow(2, attempt - 1)
        console.log(`[LLM] 等待 ${delay}ms 后重试...`)
        await sleep(delay)
      }
    }
  }
  
  throw lastError || new Error('请求失败，已达到最大重试次数')
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export interface LLMResponse {
  success: boolean
  content?: string
  error?: string
}

// 常见错别字/用词错误映射表（针对会议纪要场景）
const COMMON_ERRORS: Record<string, string> = {
  // 错别字
  '按扭': '按钮',
  '按纽': '按钮',
  '值行': '执行',
  '值班': '值班',
  '作表': '做表',
  '做用': '作用',
  '作工': '工作',
  '做业': '作业',
  '做息': '作息',
  '在坐': '在座',
  '座在': '坐在',
  '既使': '即使',
  '既然': '既然',
  '必竟': '毕竟',
  '挺而走险': '铤而走险',
  '一愁莫展': '一筹莫展',
  '不醒人事': '不省人事',
  '坐阵': '坐镇',
  '松驰': '松弛',
  '安祥': '安详',
  '脉博': '脉搏',

  // 用词错误（针对排班场景）
  '排水班': '排班',
  '排班班': '排班',
  '排班表表': '排班表',
  
  // 标点错误（已在其他地方处理，但留作备用）
  '；；': '；',
  '，，': '，',
  '。。': '。',
}

// 应用常见错误修正
function applyCommonFixes(text: string): string {
  let result = text
  for (const [error, correct] of Object.entries(COMMON_ERRORS)) {
    result = result.replace(new RegExp(error, 'g'), correct)
  }
  return result
}

function cleanContent(content: string): string {
  let cleaned = content

  // 去除控制字符
  cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

  // 去除零宽字符
  cleaned = cleaned.replace(/[\u200B\u200C\u200D\uFEFF]/g, '')

  // 去除各种装饰符号（项目符号、装饰图形、菱形等）
  // 包含：• ● ○ ◉ ◎ ▪ ▫ ◆ ◇ ◈ ▣ ▤ ▥ ▦ ▧ ▨ ▩ ▬ ▭ ▮ ▯ ■ □ ▲ △ ▼ ▽ ★ ☆ ☺ ☻ ☼ ♀ ♂ ♠ ♣ ♥ ♦ ♫ ♬
  // 以及数学符号：◇ ◆ ▶ ▷ ◀ ◁ ★ ☆ ✦ ✧ ➤ ➜ ➔ ➙ ➘ ➚ ➛ ➜ ➝ ➞ ➟ ➠ ➡ ➢ ➣ ➤ ➥ ➦ ➧ ➨ ➩ ➪ ➫ ➬ ➭ ➮ ➯ ➱ ➲ ➳ ➴ ➵ ➶ ➷ ➸ ➹ ➺ ➻ ➼ ➽ ➾ ➿ ⤴ ⤵ ⤶ ⤷ ⤸ ⤹ ⤺ ⤻ ⤼ ⤽ ⤾ ⤿ ⥀ ⥁ ⥂ ⥃ ⥄ ⥅ ⥆ ⥇ ⥈ ⥉ ⥊ ⥋ ⥌ ⥍ ⥎ ⥏ ⥐ ⥑ ⥒ ⥓ ⥔ ⥕ ⥖ ⥗ ⥘ ⥙ ⥚ ⥛ ⥜ ⥝ ⥞ ⥟ ⥠ ⥡ ⥢ ⥣ ⥤ ⥥ ⥦ ⥧ ⥨ ⥩ ⥪ ⥫ ⥬ ⥭ ⥮ ⥯ ⥰ ⥱ ⥲ ⥳ ⥴ ⥵ ⥶ ⥷ ⥸ ⥹ ⥺ ⥻ ⥼ ⥽ ⥾ ⥿
  const decorationPattern = /[\u2022\u25CF\u25CB\u25D9\u25CE\u25AA\u25AB\u25C6\u25C7\u25C8\u25E3\u25E4\u25E5\u25E6\u25E7\u25E8\u25E9\u25EA\u25EC\u25ED\u25EE\u25EF\u25A0\u25A1\u25B2\u25B3\u25BC\u25BD\u2605\u2606\u263A\u263B\u263C\u2640\u2642\u2660\u2663\u2665\u2666\u266B\u266C\u2726\u2727\u2794\u279C\u27A4\u27AF\u27B2\u27B6\u27B7\u27B8\u27B9\u27BA\u27BB\u27BC\u27BD\u27BE\u27BF\u27C0\u27C1\u27C2\u27C3\u27C4\u27C5\u27C6\u27C7\u27C8\u27C9\u27CA\u27CB\u27CC\u27CD\u27CE\u27CF\u27D0\u27D1\u27D2\u27D3\u27D4\u27D5\u27D6\u27D7\u27D8\u27D9\u27DA\u27DB\u27DC\u27DD\u27DE\u27DF\u27E0\u27E1\u27E2\u27E3\u27E4\u27E5\u27E6\u27E7\u27E8\u27E9\u27EA\u27EB\u27EC\u27ED\u27EE\u27EF\u27F0\u27F1\u27F2\u27F3\u27F4\u27F5\u27F6\u27F7\u27F8\u27F9\u27FA\u27FB\u27FC\u27FD\u27FE\u27FF\u2934\u2935\u2936\u2937\u2938\u2939\u293A\u293B\u293C\u293D\u293E\u293F\u2940\u2941\u2942\u2943\u2944\u2945\u2946\u2947\u2948\u2949\u294A\u294B\u294C\u294D\u294E\u294F\u2950\u2951\u2952\u2953\u2954\u2955\u2956\u2957\u2958\u2959\u295A\u295B\u295C\u295D\u295E\u295F\u2960\u2961\u2962\u2963\u2964\u2965\u2966\u2967\u2968\u2969\u296A\u296B\u296C\u296D\u296E\u296F\u2970\u2971\u2972\u2973\u2974\u2975\u2976\u2977\u2978\u2979\u297A\u297B\u297C\u297D\u297E\u297F]/g
  cleaned = cleaned.replace(decorationPattern, '')

  // 去除上下标数字
  cleaned = cleaned.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]/g, '')

  // 去除西文装饰引号与角引号（保留中英文引号）
  cleaned = cleaned.replace(/["`´'«»‹›]/g, '')
  cleaned = cleaned.replace(/[\u2018\u2019\u201C\u201D]/g, '')

  // 去除中文括号/书名号类残留装饰
  cleaned = cleaned.replace(/[【】〖〗〈〉《》「」『』〔〕]/g, '')

  // 逐行处理
  cleaned = cleaned.split('\n').map(line => {
    let l = line.replace(/[ \t]+/g, ' ').trim()
    // 去除行首的项目符号类装饰
    l = l.replace(/^[\.\-\*\+#>·•●○■□▲△▼▽★☆♠♣♥♦✦✧➤➜➔➙➘➚➛]\s*/, '')
    // 去除行内零散的装饰符号
    l = l.replace(/[•●○◉◎▪▫◆◇◈♠♣♥♦✦✧★☆]/g, '')
    return l
  }).join('\n')

  // 去除多余空行
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n')

  // 去除行首尾空白
  cleaned = cleaned.replace(/^ +| +$/gm, '')

  cleaned = cleaned.trim()
  return cleaned
}

function ensureProperFormatting(content: string): string {
  let result = content

  result = result.replace(/\r\n/g, '\n')

  const cnNumbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  for (const num of cnNumbers) {
    const pattern = new RegExp(`([^\\n])(${num}、)`, 'g')
    result = result.replace(pattern, '$1\n$2')
  }

  result = result.replace(/([^\n])(\s*\d+[.．、])/g, '$1\n$2')

  result = result.split('\n').map(line => {
    const trimmedLine = line.trim()
    if (trimmedLine.length === 0) return ''
    return trimmedLine
  }).filter(line => line !== undefined).join('\n')

  result = result.replace(/\n{3,}/g, '\n\n')

  result = result.split('\n').map(line => {
    const trimmedLine = line.trim()
    const match = trimmedLine.match(/^(\d+)[.．、](.+)$/)
    if (match) {
      return `${match[1]}.${match[2].trim()}`
    }
    return trimmedLine
  }).join('\n')

  return result
}

export async function organizeContentWithLLM(rawContent: string): Promise<LLMResponse> {
  try {
    const systemPrompt = `你是一个专业的会议纪要整理助手。请将用户输入的会议内容整理成结构化、内容完整、层次分明的会议纪要。

【输出层级结构 —— 严格按照以下三层格式】

第一层（一级标题）：用中文数字 + "、" 作为前缀，格式为"一、标题名称"。标题名称是该段讨论内容的主题概括，单独一行，标题名称不超过 15 个字。按一、二、三、四...顺序编号。

特别注意：如果原文内容涉及"会议结论""总结""议定事项"，必须把它作为全文最后一个一级标题，格式为 "X、会议结论"（X 是按顺序的中文数字），绝对不可以把"会议结论"写成标题下的一个内容条目。

第二层（子主题 / 小标题）：在一级标题下，如果内容包含多个讨论点，用"子主题小标题"来组织。子主题小标题是一个独立行，不带任何编号或符号，只写一个简短的主题名称（通常 4-10 个字），单独一行。例如：
查询及字段删减
移动端适配
批量审批按钮显隐规则
注意："会议结论"本身是一级标题，不是子主题小标题。会议结论下面不要使用子主题小标题。

第三层（正文内容）：在每个子主题小标题下面（或一级标题下面，如果没有子主题），写出具体内容。内容用完整的句子表达，直接写内容语句，一行一个要点。

【严格禁止事项】
1. 禁止输出只有标点的空条目。例如绝对不允许出现 "1.。" 或 "1.、" 这样的行。
2. 禁止输出只有编号没有内容的行。
3. 禁止输出解释性文字、前言、后语、代码块、markdown 符号、引号、括号说明。
4. 禁止把"会议结论"当作列表项或子主题小标题。
5. 禁止重复输出同一条内容。
6. 禁止使用"1.""2.""3."等阿拉伯数字作为内容行的编号。内容行不要任何编号。
7. 禁止出现连续重复的字，例如"则则""后后""会会"。

【写作要求】
1. 内容提炼要完整：把用户发言中的关键信息全部保留，不要漏项。
2. 语言通顺、书面化，去掉口语化表达，改为正式书面语。
3. 句子完整、有标点，使用中文标点（，。；：""（））。每条内容都是完整的陈述性句子，以"。"结尾。
4. 子主题小标题简洁清晰，通常 4-10 个字，不要加标点。
5. "岗位 + 月份"这类连接符请保留原样或用"、"连接，不要写成"岗位 月份"（不要用空格连接）。

【完整输出示例 —— 请严格模仿以下结构和风格】

一、页面功能精简与优化方案
查询及字段删减
移除页面输入查询功能；若开通 B 端权限，同步删除收入相关栏目。
取消独立的"审核状态"字段，各单据状态通过页面标签（待审、待提交、已完成）展示。

移动端适配
手机端页面做精简处理，仅保留岗位核心信息，其余内容删减。页面细节调整暂缓，后续线下碰面再沟通确认。

页面改版安排
先完成页面调整，再组织评审会议；除本次讨论页面外，其余页面保持现有样式不变。

二、批量操作规则确认
批量审批按钮显隐规则
仅当勾选数据全部为待审核状态时，展示批量审批按钮；若同时勾选待审核、待提交、已完成等多种状态，则隐藏该按钮，依靠状态标签区分数据类型。

批量操作保留依据
单服务区岗位数据量较小，极少出现四五十条大批量数据；但管理人员常负责多个服务区，因此保留批量操作功能，提升运维效率。

三、会议结论
按照议定内容完成页面精简、字段删减及移动端适配优化，页面改版完成后再组织评审。
严格执行批量审批按钮动态显隐规则，保留批量操作能力。
排班表沿用"岗位 + 月份"命名规则，无需单独新建表名。
落地全新排班流程，确定班次独立配置、人员跨岗可选、职位仅做展示的业务逻辑，按此标准推进原型及开发工作。

请严格按照上面示例的格式输出整理后的会议纪要：`

    const response = await fetchWithRetry(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-ai/DeepSeek-V3',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: rawContent }
        ],
        temperature: 0.3,
        max_tokens: 2048,
        top_p: 0.9,
        stop: ['##', '```', '```', '【总结】', '总结：']
      })
    }, 120000)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return {
        success: false,
        error: `API请求失败: ${response.status} - ${errorData.error?.message || response.statusText}`
      }
    }

    const data = await response.json()
    console.log('[LLM] 响应解析完成，choices 存在:', !!data.choices, 'choices.length:', data.choices?.length)
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const message = data.choices[0].message
      let llmContent: string = message.content || ''
      
      // DeepSeek-V4 是思考模型：可能先返回空 content，但有 reasoning_content
      // 如果 content 为空但有 reasoning_content，跳过思考内容；两者都空则报错
      if (!llmContent || !llmContent.trim()) {
        const reasoning = message.reasoning_content || ''
        console.log('[LLM] ⚠️ content为空, reasoning_content长度:', reasoning.length)
        if (reasoning.trim()) {
          return {
            success: false,
            error: '模型仅返回思考过程，未输出有效内容。请稍后重试'
          }
        }
        return {
          success: false,
          error: '模型输出为空，请重试或增加 max_tokens'
        }
      }
      
      console.log('[LLM] ✅ content长度:', llmContent.length, '前200字:', llmContent.slice(0, 200).replace(/\n/g, '\\n'))
      
      // 去除可能混入的 markdown 代码块标记
      llmContent = llmContent.replace(/```[a-zA-Z]*\n?/g, '')
      llmContent = llmContent.replace(/^```\n?/, '')
      llmContent = llmContent.replace(/\n?```$/, '')
      
      llmContent = ensureProperFormatting(llmContent)
      
      const cleanedContent = cleanContent(llmContent)
      console.log('[LLM] ✅ 清洗后内容长度:', cleanedContent.length)
      
      return {
        success: true,
        content: cleanedContent
      }
    } else {
      console.log('[LLM] ❌ API返回格式异常:', JSON.stringify(data).slice(0, 300))
      return {
        success: false,
        error: 'API返回格式错误'
      }
    }
  } catch (error) {
    console.log('[LLM] ❌ 异常:', error instanceof Error ? error.message : String(error))
    return {
      success: false,
      error: `网络错误: ${error instanceof Error ? error.message : '未知错误'}`
    }
  }
}

function normalizeHeadingNumbers(content: string): string {
  const cnNumbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
                    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十']
  const lines = content.split('\n')
  let headingCounter = 0
  const result: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    const headingMatch = trimmed.match(/^[一二三四五六七八九十]+、\s*(.*)$/)
    if (headingMatch) {
      if (headingCounter < cnNumbers.length) {
        result.push(`${cnNumbers[headingCounter]}、${headingMatch[1]}`)
        headingCounter++
      } else {
        result.push(`${headingCounter + 1}、${headingMatch[1]}`)
        headingCounter++
      }
    } else {
      result.push(line)
    }
  }

  return result.join('\n')
}

// 计算两字符串的字符重合度（去除编号与空白后）
function lineSimilarity(a: string, b: string): number {
  const clean = (s: string) => s.replace(/^[\d一二三四五六七八九十]+[\.、]\s*/, '')
                              .replace(/[\s\p{P}\p{S}]/gu, '')
  const ca = clean(a)
  const cb = clean(b)
  if (ca.length === 0 && cb.length === 0) return 1
  if (ca.length === 0 || cb.length === 0) return 0
  const setA = new Set(ca.split(''))
  let common = 0
  for (const ch of cb) {
    if (setA.has(ch)) {
      common++
      setA.delete(ch)
    }
  }
  return common / Math.max(ca.length, cb.length)
}

export async function proofreadWithLLM(content: string): Promise<LLMResponse> {
  try {
    // ====== 第一步：拆解原文——把"编号/标题前缀"与"正文内容"分离 ======
    // 这样 LLM 完全接触不到编号，就不可能改坏编号
    const originalLines = content.split('\n')
    const parsed: { prefix: string; text: string; raw: string; isHeading: boolean }[] = []

    for (const line of originalLines) {
      const trimmed = line.trim()
      if (trimmed.length === 0) {
        parsed.push({ prefix: '', text: '', raw: line, isHeading: false })
        continue
      }

      // 匹配一级标题：一、二、三、...
      const headingMatch = trimmed.match(/^([一二三四五六七八九十]+、)\s*(.*)$/)
      if (headingMatch) {
        parsed.push({ prefix: headingMatch[1] + ' ', text: headingMatch[2].trim(), raw: line, isHeading: true })
        continue
      }

      // 匹配二级内容行：1. 2. 3.  / 1、2、3、 / 1．2．3．
      const itemMatch = trimmed.match(/^(\d+[\.．、])\s*(.*)$/)
      if (itemMatch) {
        parsed.push({ prefix: itemMatch[1] + ' ', text: itemMatch[2].trim(), raw: line, isHeading: false })
        continue
      }

      // 其他行（无编号的纯文本行）
      parsed.push({ prefix: '', text: trimmed, raw: line, isHeading: false })
    }

    // ====== 第二步：只把"正文内容"部分发给 LLM 校对 ======
    // 为每一行准备一个标记，确保 LLM 输出的行数 = 输入行数
    const textOnly = parsed
      .map((p) => p.text ? p.text : '')
      .filter(t => t.length > 0)
      .join('\n')

    if (textOnly.trim().length === 0) {
      return { success: true, content: content }
    }

    const systemPrompt = `你是一个专业的中文文字校对器。你的输入是多行会议纪要文本，你的任务是逐行校对，检查并修正以下问题：

【需要修正的问题类型】
1. 错别字：识别并改正错别字，例如"排水班"改为"排班"、"按扭"改为"按钮"、"做"改为"作"（根据语境判断）
2. 用词错误：纠正用词不当或搭配错误，例如"推进流程"而非"推进排水班流程"、"严格执行"而非"严格值行"
3. 语法错误：修正主谓宾搭配不当、句式杂糅等问题
4. 标点符号错误：统一使用中文标点（，。；：""（）），修正标点位置错误
5. 表达不通顺：调整语序使语句更通顺、更符合书面语表达习惯

【操作规则 —— 必须 100% 遵守】
1. 输入有多少行，输出就必须有多少行，一行不多一行不少。
2. 每一行只输出校对后的文本，绝对不要添加任何编号、符号、标记、前缀、后缀。
3. 不要插入空行，不要删除空行，不要把多行合并，也不要把一行拆成多行。
4. 不要输出解释、前言、后语、标题、代码块、引号。
5. 只做最小必要改动：改错别字、调整标点、理顺语序。原文通顺的行就原封不动输出。
6. 保持原意不变：修改时必须保留原文的核心含义，不能增减信息。
7. 专业术语保留：如"排班表""批量审批""岗位"等专业词汇保持原样。

【校对示例】
输入：排班流程设置完成后推进原型及开发工作确保此标准推进排水班流程。
输出：排班流程设置完成后推进原型及开发工作，确保按此标准推进排班流程。

输入：严格执行批量审批按扭动态显隐规则。
输出：严格执行批量审批按钮动态显隐规则。

输入：岗位和职位信息会自动从其他系统同步过来。
输出：岗位和职位信息会自动从其他系统同步过来。

请直接逐行输出校对后的文本。`

    const response = await fetchWithRetry(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-ai/DeepSeek-V3',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: textOnly }
        ],
        temperature: 0,
        top_p: 0.9,
        max_tokens: 2048,
        stop: ['##', '```']
      })
    }, 120000)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return {
        success: false,
        error: `API请求失败: ${response.status} - ${errorData.error?.message || response.statusText}`
      }
    }

    const data = await response.json()

    console.log('[LLM-校对] 响应解析完成, choices存在:', !!data.choices)

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.log('[LLM-校对] ❌ 返回格式异常，回退原文')
      return { success: true, content: content } // 失败回退原文
    }

    // ====== 第三步：处理 LLM 输出，再次做乱码 / 符号过滤 ======
    let llmRaw: string = data.choices[0].message.content || ''
    
    // 思考模型可能返回空 content，但有 reasoning_content
    if (!llmRaw || !llmRaw.trim()) {
      const reasoning = data.choices[0].message.reasoning_content || ''
      console.log('[LLM-校对] ⚠️ content为空, reasoning长度:', reasoning.length)
      return { success: true, content: content } // 空输出回退原文
    }

    console.log('[LLM-校对] ✅ content长度:', llmRaw.length)
    
    llmRaw = llmRaw.replace(/```[a-zA-Z]*\n?/g, '')
    llmRaw = llmRaw.replace(/^```\n?/, '')
    llmRaw = llmRaw.replace(/\n?```$/, '')

    // 清理 LLM 输出中的代码块标记
    const llmLines: string[] = llmRaw.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0)

    // ====== 第四步：按原文行结构重组 ======
    // 策略：遍历 parsed 的每一行；如果这行原本有正文（text 非空），按顺序用 llmLines 中的校对结果替换；
    // 如果 llmLines 数量不够或某行校对结果明显不可用（相似度极低），则回退原文该行。
    const sourceTextLines = parsed.filter(p => p.text.length > 0)
    let llmPtr = 0

    const outputLines: string[] = []
    let fallbackCount = 0

    for (let i = 0; i < parsed.length; i++) {
      const p = parsed[i]

      // 空行 → 直接保留
      if (p.raw.trim() === '') {
        outputLines.push('')
        continue
      }

      // 非空内容行 → 尝试用 LLM 校对后的对应行
      if (p.text.length > 0 && llmPtr < llmLines.length) {
        const proofreadText = llmLines[llmPtr].trim()
        llmPtr++

        // 相似度检查：LLM 写坏了就回退原文
        const sim = lineSimilarity(p.text, proofreadText)
        // 去除校对结果可能被 LLM 误加的编号
        const cleanedProofread = proofreadText
          .replace(/^[\d一二三四五六七八九十]+[\.．、]\s*/, '')
          .replace(/^[\-\*•●○■□▲△▼▽★☆♠♣♥♦]\s*/, '')
          .trim()

        if (sim < 0.25 || cleanedProofread.length === 0) {
          // 偏差过大或空 → 回退原文
          outputLines.push((p.prefix + p.text).trim())
          fallbackCount++
        } else {
          outputLines.push((p.prefix + cleanedProofread).trim())
        }
      } else {
        // LLM 输出行数不够 → 回退原文
        outputLines.push((p.prefix + p.text).trim())
        fallbackCount++
      }
    }

    // 如果回退行超过 30% → 整体回退原文
    const totalContentLines = sourceTextLines.length
    if (totalContentLines > 0 && fallbackCount / totalContentLines > 0.3) {
      return { success: true, content: content }
    }

    // ====== 第五步：最终清理与一级标题编号归一 ======
    let result = outputLines.join('\n')
    result = cleanContent(result)
    result = normalizeHeadingNumbers(result)
    // 应用常见错误修正（如"排水班"→"排班"）
    result = applyCommonFixes(result)

    // 再做一次乱码兜底
    if (!result || result.trim().length === 0) {
      return { success: true, content: content }
    }

    return { success: true, content: result.trim() }
  } catch (error) {
    return {
      success: true, // 校对失败不出错提示，直接返回原文
      content: content
    }
  }
}
