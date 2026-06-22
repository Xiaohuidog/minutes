<script setup lang="ts">import { computed } from 'vue';
import { X, Check, AlertCircle } from 'lucide-vue-next';
import type { ProofreadSuggestion } from '@/types';
const props = defineProps<{
 show: boolean;
 suggestions: ProofreadSuggestion[];
}>();
const emit = defineEmits<{
 (e: 'close'): void;
 (e: 'apply', suggestion: ProofreadSuggestion): void;
 (e: 'apply-all'): void;
}>();
const typeLabels: Record<string, string> = {
 spelling: '拼写错误',
 grammar: '语法问题',
 style: '风格建议'
};
const typeColors: Record<string, string> = {
 spelling: 'bg-red-100 text-red-700',
 grammar: 'bg-yellow-100 text-yellow-700',
 style: 'bg-blue-100 text-blue-700'
};
const hasSuggestions = computed(() => props.suggestions.length > 0);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
      style="background-color: rgba(0, 0, 0, 0.5);"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        <div class="flex items-center justify-between p-4 border-b">
          <div class="flex items-center gap-2">
            <AlertCircle class="w-5 h-5 text-blue-600" />
            <h3 class="text-lg font-semibold text-gray-800">校对结果</h3>
          </div>
          <button
            @click="emit('close')"
            class="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X class="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        <div class="p-4 overflow-y-auto max-h-[60vh]">
          <div v-if="!hasSuggestions" class="text-center py-8">
            <Check class="w-12 h-12 text-green-500 mx-auto mb-4" />
            <p class="text-gray-600">未检测到需要修改的内容</p>
          </div>
          
          <div v-else class="space-y-4">
            <div
              v-for="suggestion in suggestions"
              :key="suggestion.id"
              class="p-4 bg-gray-50 rounded-lg"
            >
              <div class="flex items-center justify-between mb-2">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="typeColors[suggestion.type]"
                >
                  {{ typeLabels[suggestion.type] }}
                </span>
                <button
                  @click="emit('apply', suggestion)"
                  class="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  应用
                </button>
              </div>
              <div class="space-y-1">
                <p class="text-sm text-gray-500">
                  <span class="font-medium">原词：</span>
                  <span class="bg-red-100 px-1 rounded">{{ suggestion.original }}</span>
                </p>
                <p class="text-sm text-gray-500">
                  <span class="font-medium">建议：</span>
                  <span class="bg-green-100 px-1 rounded">{{ suggestion.suggestion || suggestion.original }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div v-if="hasSuggestions" class="p-4 border-t flex justify-end gap-3">
          <button
            @click="emit('close')"
            class="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
          >
            取消
          </button>
          <button
            @click="emit('apply-all')"
            class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            应用全部建议
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
