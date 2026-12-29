<template>
  <v-dialog
    v-model="dialog"
    max-width="500"
  >
    <v-card>
      <v-card-title class="d-flex justify-space-between align-center">
        <span>Support this project</span>
        <v-btn icon="mdi-close" variant="text" @click="$emit('close')"></v-btn>
      </v-card-title>
      <v-card-text class="pb-6">
        <p class="text-body-1 mb-6">
          Thanks for considering a donation. Ko-fi opens in a new tab, because it does not allow itself to be shown inside another page.
        </p>
        <v-btn
          block
          color="primary"
          size="large"
          variant="flat"
          prepend-icon="mdi-open-in-new"
          href="https://ko-fi.com/satpalkaler"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Ko-fi
        </v-btn>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: Boolean
})

const emit = defineEmits(['update:modelValue', 'close'])

const dialog = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
</script>
 