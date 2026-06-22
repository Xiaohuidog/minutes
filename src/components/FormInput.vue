<script setup lang="ts">
import { ref, computed } from 'vue'
import type { MeetingNote } from '@/types'

const props = defineProps<{
  modelValue: MeetingNote
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: MeetingNote): void
}>()

const now = new Date()
const defaultDateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

const localNote = ref<MeetingNote>({
  title: '',
  meetingTime: defaultDateTime,
  meetingTopic: '',
  projectName: '',
  participants: '',
  content: ''
})

const showErrors = ref(false)

const errors = computed(() => {
  const errs: Record<string, string> = {}
  if (!localNote.value.title.trim()) errs.title = '标题不能为空'
  if (!localNote.value.meetingTime.trim()) errs.meetingTime = '会议时间不能为空'
  if (!localNote.value.meetingTopic.trim()) errs.meetingTopic = '会议主题不能为空'
  if (!localNote.value.projectName.trim()) errs.projectName = '项目名称不能为空'
  if (!localNote.value.participants.trim()) errs.participants = '参会人员不能为空'
  if (!localNote.value.content.trim()) errs.content = '会议内容不能为空'
  return errs
})

const isValid = computed(() => Object.keys(errors.value).length === 0)

function validate(): boolean {
  showErrors.value = true
  return isValid.value
}

function clearErrors() {
  showErrors.value = false
}

function updateField(field: keyof MeetingNote, value: string) {
  localNote.value[field] = value
  emit('update:modelValue', { ...localNote.value })
}

defineExpose({
  localNote,
  errors,
  isValid,
  validate,
  clearErrors
})
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        标题 <span class="text-red-500">*</span>
      </label>
      <input
        v-model="localNote.title"
        @input="updateField('title', ($event.target as HTMLInputElement).value)"
        type="text"
        placeholder="请输入会议标题，结尾将自动添加'会议纪要'"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        :class="{ 'border-red-500': showErrors && errors.title, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.title" class="text-sm text-red-500">{{ errors.title }}</p>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        会议时间 <span class="text-red-500">*</span>
      </label>
      <input
        v-model="localNote.meetingTime"
        @input="updateField('meetingTime', ($event.target as HTMLInputElement).value)"
        type="datetime-local"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none text-left bg-white"
        :class="{ 'border-red-500': showErrors && errors.meetingTime, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.meetingTime" class="text-sm text-red-500">{{ errors.meetingTime }}</p>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        会议主题 <span class="text-red-500">*</span>
      </label>
      <input
        v-model="localNote.meetingTopic"
        @input="updateField('meetingTopic', ($event.target as HTMLInputElement).value)"
        type="text"
        placeholder="请输入会议主题"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        :class="{ 'border-red-500': showErrors && errors.meetingTopic, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.meetingTopic" class="text-sm text-red-500">{{ errors.meetingTopic }}</p>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        项目名称 <span class="text-red-500">*</span>
      </label>
      <input
        v-model="localNote.projectName"
        @input="updateField('projectName', ($event.target as HTMLInputElement).value)"
        type="text"
        placeholder="请输入项目名称"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        :class="{ 'border-red-500': showErrors && errors.projectName, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.projectName" class="text-sm text-red-500">{{ errors.projectName }}</p>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        参会人员 <span class="text-red-500">*</span>
      </label>
      <input
        v-model="localNote.participants"
        @input="updateField('participants', ($event.target as HTMLInputElement).value)"
        type="text"
        placeholder="请输入参会人员，用逗号分隔"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        :class="{ 'border-red-500': showErrors && errors.participants, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.participants" class="text-sm text-red-500">{{ errors.participants }}</p>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-gray-700">
        会议内容 <span class="text-red-500">*</span>
      </label>
      <textarea
        v-model="localNote.content"
        @input="updateField('content', ($event.target as HTMLTextAreaElement).value)"
        rows="10"
        placeholder="请输入会议内容"
        class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
        :class="{ 'border-red-500': showErrors && errors.content, 'opacity-60 cursor-not-allowed bg-gray-100': disabled }"
        :disabled="disabled"
      />
      <p v-if="showErrors && errors.content" class="text-sm text-red-500">{{ errors.content }}</p>
    </div>
  </div>
</template>
