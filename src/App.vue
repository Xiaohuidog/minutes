<script setup lang="ts">
import { ref, computed } from 'vue'
import { FileText, FileDown, FileImage, ArrowLeft, Sparkles, Loader2, RefreshCw } from 'lucide-vue-next'
import type { MeetingNote } from '@/types'
import { exportToPdf, exportToWord } from '@/utils/exporter'
import { generateFullTitle } from '@/utils/formatter'
import { organizeContentWithLLM, proofreadWithLLM } from '@/utils/llm'
import FormInput from '@/components/FormInput.vue'
import PreviewPanel from '@/components/PreviewPanel.vue'

const currentView = ref<'form' | 'preview'>('form')
const note = ref<MeetingNote>({
  title: '',
  meetingTime: '',
  meetingTopic: '',
  projectName: '',
  participants: '',
  content: ''
})

// 保存用户原始输入内容，用于重新整理
const originalContent = ref('')

const isOrganizing = ref(false)
const isProofreading = ref(false)
const errorMessage = ref('')

const formRef = ref<InstanceType<typeof FormInput> | null>(null)
const previewRef = ref<InstanceType<typeof PreviewPanel> | null>(null)

const fullTitle = computed(() => generateFullTitle(note.value.title))

function showError(msg: string) {
  errorMessage.value = msg
  setTimeout(() => {
    if (errorMessage.value === msg) {
      errorMessage.value = ''
    }
  }, 6000)
}

function handleNoteUpdate(value: MeetingNote) {
  note.value = value
}

function switchToForm() {
  if (formRef.value) {
    formRef.value.clearErrors()
  }
  currentView.value = 'form'
}

async function handleOrganizeWithLLM() {
  console.log('[App] 点击 AI整理')
  if (formRef.value) {
    const isValid = formRef.value.validate()
    console.log('[App] 表单校验结果:', isValid)
    if (!isValid) {
      return
    }
  }
  
  errorMessage.value = ''
  originalContent.value = note.value.content
  console.log('[App] 原始内容长度:', note.value.content?.length || 0)
  
  isOrganizing.value = true
  try {
    console.log('[App] 开始调用 LLM...')
    const result = await organizeContentWithLLM(note.value.content)
    console.log('[App] LLM返回:', { success: result.success, contentLen: result.content?.length || 0, error: result.error })
    if (result.success && result.content) {
      note.value.content = result.content
      currentView.value = 'preview'
    } else {
      showError(`整理失败: ${result.error || '未知错误'}`)
    }
  } catch (error) {
    console.log('[App] ❌ 捕获异常:', error)
    showError(`整理失败: ${error instanceof Error ? error.message : '未知错误'}`)
  } finally {
    isOrganizing.value = false
    console.log('[App] 流程结束')
  }
}

async function handleReorganize() {
  console.log('[App] 点击重新整理按钮')
  console.log('[App] isOrganizing:', isOrganizing.value, 'isProofreading:', isProofreading.value)
  
  if (!note.value.content.trim()) {
    showError('没有可用的内容')
    return
  }
  
  errorMessage.value = ''
  isOrganizing.value = true
  console.log('[App] 开始重新整理...')
  
  try {
    const result = await organizeContentWithLLM(note.value.content)
    console.log('[App] 重新整理完成:', { success: result.success, contentLen: result.content?.length || 0 })
    
    if (result.success && result.content) {
      note.value.content = result.content
      console.log('[App] 内容已更新')
    } else {
      showError(`重新整理失败: ${result.error || '未知错误'}`)
    }
  } catch (error) {
    console.log('[App] 重新整理异常:', error)
    showError(`重新整理失败: ${error instanceof Error ? error.message : '未知错误'}`)
  } finally {
    isOrganizing.value = false
    console.log('[App] 重新整理结束')
  }
}

async function handleProofreadWithLLM() {
  if (!note.value.content.trim()) {
    showError('请先输入会议内容')
    return
  }
  
  errorMessage.value = ''
  isProofreading.value = true
  try {
    const result = await proofreadWithLLM(note.value.content)
    if (result.success && result.content) {
      note.value.content = result.content
    } else {
      showError(`校对失败: ${result.error || '未知错误'}`)
    }
  } catch (error) {
    showError(`校对失败: ${error instanceof Error ? error.message : '未知错误'}`)
  } finally {
    isProofreading.value = false
  }
}

function handleContentUpdate(newContent: string) {
  note.value.content = newContent
}

async function handleExportPdf() {
  try {
    let exportElement: HTMLElement | null = null
    
    if (previewRef.value && previewRef.value.getExportElement) {
      exportElement = previewRef.value.getExportElement()
    }
    
    if (!exportElement) {
      exportElement = document.querySelector('.meeting-note') as HTMLElement | null
    }
    
    if (!exportElement) {
      alert('导出失败：找不到内容区域')
      return
    }
    
    await exportToPdf(exportElement, fullTitle.value)
  } catch (error) {
    alert('导出PDF失败，请重试')
  }
}

function handleExportWord() {
  try {
    exportToWord(note.value, fullTitle.value)
  } catch (error) {
    alert('导出Word失败，请重试')
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
    <header class="bg-white shadow-sm border-b border-gray-100">
      <div class="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div class="flex items-center gap-3 w-full sm:w-auto justify-start">
          <div class="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <FileText class="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 class="text-xl font-bold text-gray-800">会议纪要助手</h1>
            <p class="text-sm text-gray-500">快速创建、编辑和导出会议纪要</p>
          </div>
        </div>

        <div v-if="currentView === 'preview'" class="flex flex-row items-center gap-2 flex-nowrap whitespace-nowrap justify-end w-full sm:w-auto">
          <button
            @click="handleProofreadWithLLM"
            :disabled="isProofreading || isOrganizing"
            class="flex items-center justify-center gap-2 flex-shrink-0 w-24 sm:w-28 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            <Loader2 v-if="isProofreading" class="w-4 h-4 animate-spin" />
            <Sparkles v-else class="w-4 h-4" />
            <span>{{ isProofreading ? '校对中...' : 'AI校对' }}</span>
          </button>

          <button
            @click="handleExportWord"
            :disabled="isOrganizing || isProofreading"
            class="flex items-center justify-center gap-2 flex-shrink-0 w-24 sm:w-28 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            <FileDown class="w-4 h-4" />
            <span>导出Word</span>
          </button>
          <button
            @click="handleExportPdf"
            :disabled="isOrganizing || isProofreading"
            class="flex items-center justify-center gap-2 flex-shrink-0 w-24 sm:w-28 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            <FileImage class="w-4 h-4" />
            <span>导出PDF</span>
          </button>
        </div>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto px-4 py-8">
      <div v-if="errorMessage" class="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
        {{ errorMessage }}
      </div>
      
      <div v-if="currentView === 'form'" class="w-full mx-auto">
        <div class="bg-white rounded-xl shadow-lg p-4 sm:p-6 md:p-8">
          <div class="max-w-5xl mx-auto">
            <div class="flex items-center gap-2 mb-6">
              <h2 class="text-lg font-semibold text-gray-800">填写会议信息</h2>
            </div>
            
            <FormInput
              ref="formRef"
              :model-value="note"
              :disabled="isOrganizing"
              @update:model-value="handleNoteUpdate"
            />
            
            <div class="mt-8 flex justify-end">
              <button
                @click="handleOrganizeWithLLM"
                :disabled="isOrganizing || !note.content.trim()"
                class="flex items-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <Loader2 v-if="isOrganizing" class="w-5 h-5 animate-spin" />
                <Sparkles v-else class="w-5 h-5" />
                <span>{{ isOrganizing ? 'AI整理中...' : 'AI整理' }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else class="relative">
        <div class="flex items-center justify-between mb-4">
          <button
            @click="switchToForm"
            class="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors"
          >
            <ArrowLeft class="w-5 h-5" />
            <span>返回</span>
          </button>
          
          <button
            @click="handleReorganize"
            :disabled="isOrganizing || isProofreading"
            class="flex items-center gap-2 text-blue-600 hover:text-blue-700 transition-colors disabled:text-gray-400 disabled:cursor-not-allowed"
            style="margin-left: -30px; margin-right: 10px;"
          >
            <Loader2 v-if="isOrganizing" class="w-5 h-5 animate-spin" />
            <RefreshCw v-else class="w-5 h-5" />
            <span class="underline" style="text-underline-offset: 4px; text-decoration-thickness: 1px;">{{ isOrganizing ? '重新生成中...' : '重新整理' }}</span>
          </button>
        </div>
        
        <PreviewPanel
          ref="previewRef"
          :title="note.title"
          :meeting-time="note.meetingTime"
          :meeting-topic="note.meetingTopic"
          :project-name="note.projectName"
          :participants="note.participants"
          :content="note.content"
          :disabled="isOrganizing || isProofreading"
          @update:content="handleContentUpdate"
        />
      </div>
    </main>
    
    <footer class="bg-white border-t border-gray-100 mt-auto">
      <div class="max-w-7xl mx-auto px-4 py-4 text-center text-sm text-gray-500 space-y-1">
        <div>会议纪要助手 - 让会议记录更高效</div>
        <div class="text-xs text-gray-400">Copyright © 2026 xHui Studio</div>
      </div>
    </footer>
  </div>
</template>
