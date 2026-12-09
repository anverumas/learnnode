<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Search characters by name...',
  },
})

const emit = defineEmits(['search', 'update:modelValue'])

const query = ref(props.modelValue)

watch(
  () => props.modelValue,
  (val) => {
    if (val !== query.value) {
      query.value = val
    }
  }
)

function onInput() {
  emit('update:modelValue', query.value)
}

function submitSearch() {
  emit('search', query.value.trim())
}
</script>

<template>
  <form class="search-bar" @submit.prevent="submitSearch">
    <input
      v-model="query"
      type="search"
      class="search-input"
      :placeholder="placeholder"
      aria-label="Search characters by name"
      @input="onInput"
      @keydown.enter.prevent="submitSearch"
    />
    <button type="submit" class="search-btn">
      Search
    </button>
  </form>
</template>
