export interface MeetingNote {
  title: string
  meetingTime: string
  meetingTopic: string
  projectName: string
  participants: string
  content: string
}

export interface ProofreadResult {
  suggestions: ProofreadSuggestion[]
}

export interface ProofreadSuggestion {
  id: number
  original: string
  suggestion: string
  type: 'spelling' | 'grammar' | 'style'
  position: number
}

export interface FormattedSection {
  type: 'title' | 'heading' | 'subheading' | 'paragraph' | 'list'
  content: string
  level?: number
  items?: string[]
}
