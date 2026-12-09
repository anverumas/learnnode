
<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true
  },
  totalPages: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['page-change'])

// Create the list of visible page numbers
const pages = computed(() => {
  const total = props.totalPages
  const current = props.currentPage

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const visiblePages = new Set([
    1,
    total,
    current - 1,
    current,
    current + 1
  ])

  const sortedPages = [...visiblePages]
    .filter(page => page >= 1 && page <= total)
    .sort((a, b) => a - b)

  const result = []

  for (let i = 0; i < sortedPages.length; i++) {
    result.push(sortedPages[i])

    const nextPage = sortedPages[i + 1]

    if (nextPage && nextPage - sortedPages[i] === 2) {
      result.push(sortedPages[i] + 1)
    } else if (nextPage && nextPage - sortedPages[i] > 2) {
      result.push('...')
    }
  }

  return result
})

// Send selected page to parent
function changePage(page) {
  if (
    page < 1 ||
    page > props.totalPages ||
    page === props.currentPage
  ) {
    return
  }

  emit('page-change', page)
}
</script>

<template>
  <nav class="pagination">

    <button
      class="page-button"
      :disabled="currentPage === 1"
      @click="changePage(currentPage - 1)"
    >
      Previous
    </button>

    <template v-for="(page, index) in pages" :key="index">

      <span
        v-if="page === '...'"
        class="ellipsis"
      >
        …
      </span>

      <button
        v-else
        class="page-button"
        :class="{ active: currentPage === page }"
        :aria-current="currentPage === page ? 'page' : undefined"
        @click="changePage(page)"
      >
        {{ page }}
      </button>

    </template>

    <button
      class="page-button"
      :disabled="currentPage === totalPages"
      @click="changePage(currentPage + 1)"
    >
      Next
    </button>

  </nav>
</template>
