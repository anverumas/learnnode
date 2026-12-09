
<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import PaginationBar from './components/PaginationBar.vue'

const characters = ref([])
const currentPage = ref(
  Math.max(1, Number(new URLSearchParams(window.location.search).get('page')) || 1)
)
const totalPages = ref(0)
const isLoading = ref(false)
const errorMessage = ref('')

// Get characters from Rick and Morty API
watch(currentPage, async (page, oldPage, onCleanup) => {
  const controller = new AbortController()

  onCleanup(() => controller.abort())

  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch(
      `https://rickandmortyapi.com/api/character?page=${page}`,
      { signal: controller.signal }
    )

    if (!response.ok) {
      throw new Error('Failed to load characters')
    }

    const data = await response.json()

    characters.value = data.results
    totalPages.value = data.info.pages

    // Update URL without reloading the page
    const url = new URL(window.location.href)
    url.searchParams.set('page', page)
    window.history.replaceState({}, '', url)

    // Scroll to the character list
    if (oldPage !== undefined) {
      document.querySelector('#character-list')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    }

  } catch (error) {
    if (error.name !== 'AbortError') {
      errorMessage.value = error.message
      characters.value = []
    }
  } finally {
    if (!controller.signal.aborted) {
      isLoading.value = false
    }
  }
}, { immediate: true })

// Handle browser back and forward buttons
function handlePopState() {
  const page = Number(
    new URLSearchParams(window.location.search).get('page')
  ) || 1

  currentPage.value = Math.max(1, Math.min(page, totalPages.value || page))
}

onMounted(() => {
  window.addEventListener('popstate', handlePopState)
})

onUnmounted(() => {
  window.removeEventListener('popstate', handlePopState)
})

// Handle page selection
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

    <p v-if="errorMessage" class="error">
      {{ errorMessage }}
    </p>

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

            <p>
              Status: {{ character.status }}
            </p>

            <p>
              Species: {{ character.species }}
            </p>

            <p>
              Location: {{ character.location.name }}
            </p>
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
