<script setup>
import { computed, ref, onMounted, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import SearchBar from './components/SearchBar.vue'
import PaginationBar from './components/PaginationBar.vue'

const allCharacters = ref([])
const searchQuery = ref('')
const currentPage = ref(1)
const isLoading = ref(true)
const errorMessage = ref('')
const pageSize = 20

const filteredCharacters = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  if (!query) {
    return allCharacters.value
  }

  return allCharacters.value.filter(character =>
    character.name.toLowerCase().includes(query)
  )
})

const totalPages = computed(() =>
  Math.ceil(filteredCharacters.value.length / pageSize)
)

const isNotFound = computed(() =>
  !isLoading.value && filteredCharacters.value.length === 0
)

const characters = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredCharacters.value.slice(start, start + pageSize)
})

function handleSearchInput(value) {
  searchQuery.value = value
  currentPage.value = 1
}

function handleSearchSubmit(value) {
  handleSearchInput(value.trim())
}

function handlePageChange(page) {
  currentPage.value = page
  nextTick(() => {
    document.querySelector('#character-list')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  })
}

async function loadCharacters() {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}characters.json`)
    if (!response.ok) {
      throw new Error(`Failed to load character data (${response.status})`)
    }

    const data = await response.json()
    if (!Array.isArray(data)) {
      throw new Error('Character data has an invalid format')
    }
    allCharacters.value = data
  } catch (err) {
    errorMessage.value = err.message || 'Something went wrong while loading characters.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadCharacters)
</script>

<template>
  <main class="container">
    <RouterLink class="page-switch" to="/intersection-observer">
      My Web API Demo — Intersection Observer API
    </RouterLink>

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