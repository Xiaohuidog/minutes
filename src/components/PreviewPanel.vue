<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { formatContent, generateFullTitle, formatDateTime } from '@/utils/formatter'

const props = defineProps<{
  title: string
  meetingTime: string
  meetingTopic: string
  projectName: string
  participants: string
  content: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:content', value: string): void
}>()

const localContent = ref(props.content)
const exportRef = ref<HTMLElement | null>(null)

watch(
  () => props.content,
  (newVal) => {
    if (newVal !== localContent.value) {
      localContent.value = newVal
    }
  }
)

function handleContentInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  localContent.value = target.value
  emit('update:content', localContent.value)
}

function getExportElement(): HTMLElement | null {
  return exportRef.value
}

defineExpose({
  getExportElement
})

const fullTitle = computed(() => generateFullTitle(props.title))
const formattedTime = computed(() => formatDateTime(props.meetingTime))
const sections = computed(() => formatContent(localContent.value))
</script>

<template>
  <div class="bg-white rounded-lg shadow-lg p-4 sm:p-6 md:p-8 min-h-[600px]">
    <div ref="exportRef" class="meeting-note export-content" style="padding: 20px; padding-bottom: 40px; width: 100%; max-width: 900px; margin: 0 auto;">
      <h1 style="font-size: 24px; font-weight: bold; text-align: center; padding-bottom: 20px; margin-bottom: 25px; border-bottom: 2px solid #ddd;">
        {{ fullTitle }}
      </h1>
      
      <div style="line-height: 1.8; margin-bottom: 20px; font-size: 14px;">
        <div style="margin-bottom: 8px;">
          <span style="font-weight: bold; display: inline-block; min-width: 80px;">会议时间：</span>
          <span>{{ formattedTime }}</span>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="font-weight: bold; display: inline-block; min-width: 80px;">会议主题：</span>
          <span>{{ meetingTopic }}</span>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="font-weight: bold; display: inline-block; min-width: 80px;">项目名称：</span>
          <span>{{ projectName }}</span>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="font-weight: bold; display: inline-block; min-width: 80px;">参会人员：</span>
          <span>{{ participants }}</span>
        </div>
      </div>
      
      <div style="line-height: 1.8; font-size: 14px;">
        <template v-for="(section, index) in sections" :key="index">
          <div v-if="section.type === 'heading'" style="margin-top: 20px; margin-bottom: 10px;">
            <h2 style="font-size: 16px; font-weight: bold; color: #222;">
              {{ section.content }}
            </h2>
          </div>

          <div v-else-if="section.type === 'subheading'" style="margin-top: 14px; margin-bottom: 8px; margin-left: 4px;">
            <span style="font-size: 15px; font-weight: 700; color: #333;">
              {{ section.content }}
            </span>
          </div>
          
          <div v-else-if="section.type === 'list'" style="margin-left: 8px;">
            <div v-for="(item, itemIndex) in section.items" :key="itemIndex" style="margin-bottom: 8px;">
              <span style="margin-right: 8px;">{{ itemIndex + 1 }}.</span>
              <span style="word-break: break-word;">{{ item }}</span>
            </div>
          </div>
          
          <p v-else style="word-break: break-word; margin-bottom: 10px; margin-left: 8px;">
            {{ section.content }}
          </p>
        </template>
      </div>
    </div>
    
    <div class="mt-8 pt-6 border-t border-gray-200">
      <label class="block text-sm font-semibold text-gray-700 mb-3">
        会议内容（可编辑）
      </label>
      <textarea
        :value="localContent"
        @input="handleContentInput"
        rows="12"
        placeholder="会议内容将显示在此处，您可以直接修改..."
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y leading-relaxed"
        :class="{ 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      ></textarea>
    </div>
  </div>
</template>

<style scoped>
.export-content {
  font-family: 'SimSun', 'Songti SC', 'Noto Serif CJK SC', -apple-system, 'Helvetica Neue', Arial, sans-serif;
  font-size: 14px;
  line-height: 1.8;
  color: #333;
  max-width: 800px;
  margin: 0 auto;
}
</style>
