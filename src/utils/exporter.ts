import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import PizZip from 'pizzip'
import { saveAs } from 'file-saver'
import { generateFullTitle } from './formatter'

function formatDateOnly(dateTimeStr: string): string {
  if (!dateTimeStr) return ''
  
  const dateMatch = dateTimeStr.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/)
  if (dateMatch) {
    const year = parseInt(dateMatch[1])
    const month = parseInt(dateMatch[2])
    const day = parseInt(dateMatch[3])
    return `${year}年${month}月${day}日`
  }
  
  const date = new Date(dateTimeStr)
  if (!isNaN(date.getTime())) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
  }
  
  return dateTimeStr
}

const WORD_TEMPLATE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<?mso-application progid="Word.Document"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>
<w:p>
<w:pPr>
<w:jc w:val="left"/>
<w:spacing w:before="300" w:after="400" w:line="480" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
<w:sz w:val="64"/>
<w:szCs w:val="64"/>
</w:rPr>
<w:t xml:space="preserve">##title##</w:t>
</w:r>
</w:p>
<w:p>
<w:pPr>
<w:spacing w:before="200" w:after="100" w:line="360" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
</w:rPr>
<w:t xml:space="preserve">会议时间：</w:t>
</w:r>
<w:r>
<w:t xml:space="preserve">##meetingTime##</w:t>
</w:r>
</w:p>
<w:p>
<w:pPr>
<w:spacing w:before="100" w:after="100" w:line="360" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
</w:rPr>
<w:t xml:space="preserve">会议主题：</w:t>
</w:r>
<w:r>
<w:t xml:space="preserve">##meetingTopic##</w:t>
</w:r>
</w:p>
<w:p>
<w:pPr>
<w:spacing w:before="100" w:after="100" w:line="360" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
</w:rPr>
<w:t xml:space="preserve">项目名称：</w:t>
</w:r>
<w:r>
<w:t xml:space="preserve">##projectName##</w:t>
</w:r>
</w:p>
<w:p>
<w:pPr>
<w:spacing w:before="100" w:after="200" w:line="360" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
</w:rPr>
<w:t xml:space="preserve">参会人员：</w:t>
</w:r>
<w:r>
<w:t xml:space="preserve">##participants##</w:t>
</w:r>
</w:p>
<w:p>
<w:pPr>
<w:spacing w:before="300"/>
</w:pPr>
</w:p>
##contentSections##
</w:body>
</w:document>`

function looksLikeSubheading(line: string, nextLine: string | null): boolean {
  const t = line.trim()
  if (t.length === 0) return false
  if (t.length < 2 || t.length > 16) return false
  if (/^[\d一二三四五六七八九十]+[\.．、]/.test(t)) return false
  if (/^[\-\*•●○◉◎★☆▪▫◆◇▲△▼▽▬■□♠♣♥♦]/.test(t)) return false
  if (/[。！？!?]$/.test(t)) return false
  if (/[,，。；;!?！？]/.test(t)) return false
  if (/^(会议结论|会议小结|总结|议定事项|核心结论|主要结论)/.test(t)) return false
  if (nextLine) {
    const nt = nextLine.trim().replace(/^\d+[\.\uff0e、]\s*/, '').replace(/^[一二三四五六七八九十]+、\s*/, '')
    if (/^[一二三四五六七八九十]+、/.test(nextLine.trim())) return false
    const looksLikeContent = nt.length >= 5 && /[。，；,;]/.test(nt)
    if (!looksLikeContent) return false
  }
  return true
}

function formatContentForWord(content: string): string {
  const lines = content.split('\n').filter(line => line.trim())
  let result = ''
  let listCounter = 0
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const nextLine = i + 1 < lines.length ? lines[i + 1] : null
    
    if (trimmed.match(/^[一二三四五六七八九十]+、/)) {
      listCounter = 0
      result += `<w:p>
<w:pPr>
<w:spacing w:before="300" w:after="100" w:line="360" w:lineRule="auto"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
<w:sz w:val="32"/>
<w:szCs w:val="32"/>
</w:rPr>
<w:t xml:space="preserve">${trimmed}</w:t>
</w:r>
</w:p>`
    } else if (looksLikeSubheading(trimmed, nextLine)) {
      listCounter = 0
      result += `<w:p>
<w:pPr>
<w:spacing w:before="200" w:after="100" w:line="360" w:lineRule="auto"/>
<w:ind w:left="210"/>
</w:pPr>
<w:r>
<w:rPr>
<w:b/>
<w:sz w:val="24"/>
<w:szCs w:val="24"/>
</w:rPr>
<w:t xml:space="preserve">${trimmed}</w:t>
</w:r>
</w:p>`
    } else if (trimmed.match(/^\d+[\.\uff0e]/)) {
      const match = trimmed.match(/^(\d+[\.\uff0e])\s*(.+)$/)
      if (match) {
        listCounter = parseInt(match[1])
        result += `<w:p>
<w:pPr>
<w:spacing w:before="100" w:after="100" w:line="360" w:lineRule="auto"/>
<w:ind w:left="420"/>
</w:pPr>
<w:r>
<w:rPr>
<w:sz w:val="21"/>
<w:szCs w:val="21"/>
</w:rPr>
<w:t xml:space="preserve">${match[1]}</w:t>
</w:r>
<w:r>
<w:rPr>
<w:sz w:val="21"/>
<w:szCs w:val="21"/>
</w:rPr>
<w:t xml:space="preserve">${match[2]}</w:t>
</w:r>
</w:p>`
        listCounter++
      }
    } else {
      listCounter++
      result += `<w:p>
<w:pPr>
<w:spacing w:before="100" w:after="100" w:line="360" w:lineRule="auto"/>
<w:ind w:left="420"/>
</w:pPr>
<w:r>
<w:rPr>
<w:sz w:val="21"/>
<w:szCs w:val="21"/>
</w:rPr>
<w:t xml:space="preserve">${listCounter}.</w:t>
</w:r>
<w:r>
<w:rPr>
<w:sz w:val="21"/>
<w:szCs w:val="21"/>
</w:rPr>
<w:t xml:space="preserve">${trimmed}</w:t>
</w:r>
</w:p>`
    }
  }
  
  return result
}

export async function exportToPdf(element: HTMLElement, filename: string): Promise<void> {
  try {
    const canvas = await html2canvas(element, {
      scale: 3,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    })
    
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })
    
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    
    const pageMargin = 20
    
    const imgWidthInMm = canvas.width * 0.264583 / 3
    const imgHeightInMm = canvas.height * 0.264583 / 3
    
    const availableWidth = pdfWidth - pageMargin * 2
    const availableHeight = pdfHeight - pageMargin * 2
    
    const ratio = Math.min(availableWidth / imgWidthInMm, availableHeight / imgHeightInMm)
    const finalWidth = imgWidthInMm * ratio
    const finalHeight = imgHeightInMm * ratio
    
    const x = (pdfWidth - finalWidth) / 2
    const y = pageMargin
    
    pdf.addImage(imgData, 'PNG', x, y, finalWidth, finalHeight)
    pdf.save(`${filename}.pdf`)
  } catch (error) {
    console.error('导出PDF失败:', error)
    throw new Error('导出PDF失败')
  }
}

export function exportToWord(note: {
  title: string
  meetingTime: string
  meetingTopic: string
  projectName: string
  participants: string
  content: string
}, filename: string): void {
  try {
    const contentSections = formatContentForWord(note.content)
    
    const templateContent = WORD_TEMPLATE
      .replace('##title##', generateFullTitle(note.title))
      .replace('##meetingTime##', formatDateOnly(note.meetingTime))
      .replace('##meetingTopic##', note.meetingTopic)
      .replace('##projectName##', note.projectName)
      .replace('##participants##', note.participants)
      .replace('##contentSections##', contentSections)
    
    const zip = new PizZip()
    zip.file('word/document.xml', templateContent)
    
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`)
    
    zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`)
    
    zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/></Relationships>`)
    
    const blob = zip.generate({ type: 'blob' })
    saveAs(blob, `${filename}.docx`)
  } catch (error) {
    console.error('导出Word失败:', error)
    throw new Error('导出Word失败')
  }
}
