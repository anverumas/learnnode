
<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import PaginationBar from './components/PaginationBar.vue'

const characters = ref([])
const currentPage = ref(
  Math.max(1, Number(new URLSearchParams(window.location.search).get('page')) || 1)
)
const totalPages = ref(0)
const isLoading = ref(false)
const errorMessage = ref('')

const pageCache = new Map()
let debounceTimer = null
let activeController = null

function syncUrl(page, replace = false) {
  const url = new URL(window.location.href)
  url.searchParams.set('page', String(page))
  if (replace) {
    window.history.replaceState({ page }, '', url)
  } else {
    window.history.pushState({ page }, '', url)
  }
}

async function scrollToList() {
  await nextTick()
  document.querySelector('#character-list')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

async function fetchPage(page, controller, shouldScroll) {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(`/api/character?page=${page}`, {
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`Failed to load characters (${response.status})`)
    }

    const data = await response.json()
    if (controller.signal.aborted) return

    pageCache.set(page, {
      results: data.results,
      pages: data.info.pages,
    })

    characters.value = data.results
    totalPages.value = data.info.pages

    if (shouldScroll) {
      await scrollToList()
    }
  } catch (error) {
    if (!controller.signal.aborted && error.name !== 'AbortError') {
      errorMessage.value = error.message || 'Failed to fetch'
      characters.value = []
    }
  } finally {
    if (!controller.signal.aborted) {
      isLoading.value = false
    }
  }
}

function scheduleLoad(page, { immediate = false, scroll = false, updateHistory = true } = {}) {
  clearTimeout(debounceTimer)
  activeController?.abort()

  if (updateHistory) {
    syncUrl(page, immediate && !scroll)
  }

  const cached = pageCache.get(page)
  if (cached) {
    errorMessage.value = ''
    isLoading.value = false
    characters.value = cached.results
    totalPages.value = cached.pages
    if (scroll) {
      scrollToList()
    }
    return
  }

  const run = () => {
    const controller = new AbortController()
    activeController = controller
    fetchPage(page, controller, scroll)
  }

  if (immediate) {
    run()
  } else {
    debounceTimer = setTimeout(run, 200)
  }
}

watch(currentPage, (page, oldPage) => {
  if (oldPage === undefined) return
  scheduleLoad(page, { immediate: false, scroll: true, updateHistory: true })
})

function handlePopState() {
  const page =
    Number(new URLSearchParams(window.location.search).get('page')) || 1
  const clamped = Math.max(1, Math.min(page, totalPages.value || page))
  currentPage.value = clamped
  scheduleLoad(clamped, { immediate: true, scroll: true, updateHistory: false })
}

function retryCurrentPage() {
  pageCache.delete(currentPage.value)
  scheduleLoad(currentPage.value, { immediate: true, scroll: false, updateHistory: false })
}

onMounted(() => {
  window.addEventListener('popstate', handlePopState)
  scheduleLoad(currentPage.value, { immediate: true, scroll: false, updateHistory: true })
})

onUnmounted(() => {
  clearTimeout(debounceTimer)
  activeController?.abort()
  window.removeEventListener('popstate', handlePopState)
})

function changePage(page) {
  currentPage.value = page
}
</script>

<template>
  <main class="container">
    <h1>Rick and Morty Characters</h1>

    <p v-if="isLoading" class="loading">
      Loading characters...
    </p>

    <div v-if="errorMessage && !isLoading" class="error-box">
      <p class="error">{{ errorMessage }}</p>
      <button type="button" @click="retryCurrentPage">Retry</button>
    </div>

    <Transition name="fade" mode="out-in">
      <div
        v-if="!isLoading && characters.length"
        id="character-list"
        :key="currentPage"
        class="character-grid"
      >
        <article
          v-for="character in characters"
          :key="character.id"
          class="character-card"
        >
          <img
            :src="character.image"
            :alt="character.name"
          />

          <div class="character-info">
            <h2>{{ character.name }}</h2>
            <p>Status: {{ character.status }}</p>
            <p>Species: {{ character.species }}</p>
            <p>Location: {{ character.location.name }}</p>
          </div>
        </article>
      </div>
    </Transition>

    <PaginationBar
      v-if="totalPages > 0"
      :current-page="currentPage"
      :total-pages="totalPages"
      @page-change="changePage"
    />

    <p class="page-info" v-if="totalPages">
      Page {{ currentPage }} of {{ totalPages }}
    </p>
  </main>
</template>