<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import SearchBar from './components/SearchBar.vue'
import PaginationBar from './components/PaginationBar.vue'
import { debounce } from './debounce'

const characters = ref([])
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(0)
const isLoading = ref(false)
const errorMessage = ref('')
const isNotFound = ref(false)

let debounceTimer = null
let activeController = null

const API_BASE = '/api/character'

function buildUrl(page, name) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  if (name && name.trim()) {
    params.set('name', name.trim())
  }
  return `${API_BASE}?${params.toString()}`
}

async function fetchCharacters({ page = 1, name = '', controller, scroll = false } = {}) {
  isLoading.value = true
  errorMessage.value = ''
  isNotFound.value = false

  try {
    const url = buildUrl(page, name)
    const response = await fetch(url, { signal: controller.signal })

    if (controller.signal.aborted) return

    if (response.status === 404) {
      characters.value = []
      totalPages.value = 0
      isNotFound.value = true
      return
    }

    if (!response.ok) {
      throw new Error(`Failed to load characters (${response.status})`)
    }

    const data = await response.json()
    if (controller.signal.aborted) return

    characters.value = data.results || []
    totalPages.value = data.info?.pages || 0

    if (scroll) {
      await nextTick()
      document.querySelector('#character-list')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  } catch (err) {
    if (err.name === 'AbortError' || controller.signal.aborted) {
      return
    }
    errorMessage.value = err.message || 'Something went wrong while fetching characters.'
    characters.value = []
    totalPages.value = 0
  } finally {
    if (!controller.signal.aborted) {
      isLoading.value = false
    }
  }
}

function scheduleLoad({ page = 1, name = '', immediate = false, scroll = false } = {}) {
  clearTimeout(debounceTimer)
  activeController?.abort()

  const run = () => {
    const controller = new AbortController()
    activeController = controller
    fetchCharacters({ page, name, controller, scroll })
  }

  if (immediate) {
    run()
  } else {
    debounceTimer = setTimeout(run, 300)
  }
}

const debouncedSearch = debounce((value) => {
  currentPage.value = 1
  scheduleLoad({ page: 1, name: value, immediate: true, scroll: false })
}, 400)

function handleSearchInput(value) {
  searchQuery.value = value
  debouncedSearch(value)
}

function handleSearchSubmit(value) {
  debouncedSearch.cancel()
  searchQuery.value = value
  currentPage.value = 1
  scheduleLoad({ page: 1, name: value, immediate: true, scroll: false })
}

function handlePageChange(page) {
  debouncedSearch.cancel()
  currentPage.value = page
  scheduleLoad({ page, name: searchQuery.value, immediate: true, scroll: true })
}

onMounted(() => {
  scheduleLoad({ page: currentPage.value, name: searchQuery.value, immediate: true, scroll: false })
})

onUnmounted(() => {
  clearTimeout(debounceTimer)
  debouncedSearch.cancel()
  activeController?.abort()
})
</script>

<template>
  <main class="container">
    <h1>Rick and Morty Characters</h1>

    <SearchBar
      :model-value="searchQuery"
      @update:model-value="handleSearchInput"
      @search="handleSearchSubmit"
    />

    <p v-if="isLoading" class="loading">
      Loading characters...
    </p>

    <p v-else-if="errorMessage" class="error" role="alert">
      {{ errorMessage }}
    </p>

    <p v-else-if="isNotFound" class="empty-state">
      No characters found
    </p>

    <div
      v-else-if="characters.length"
      id="character-list"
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
          loading="lazy"
        />
        <div class="character-info">
          <h2>{{ character.name }}</h2>
          <p>Status: {{ character.status }}</p>
          <p>Species: {{ character.species }}</p>
          <p>Location: {{ character.location?.name }}</p>
        </div>
      </article>
    </div>

    <PaginationBar
      v-if="totalPages > 0 && !isNotFound"
      :current-page="currentPage"
      :total-pages="totalPages"
      @page-change="handlePageChange"
    />

    <p v-if="totalPages > 0 && !isNotFound" class="page-info">
      Page {{ currentPage }} of {{ totalPages }}
    </p>
  </main>
</template>