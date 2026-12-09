<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'

const isSupported = typeof window !== 'undefined' && 'IntersectionObserver' in window

const threshold = ref(0.5)
const isObserving = ref(false)
const result = ref(null)
const error = ref(null)
const cardRefs = ref([])

const items = [
  { id: 1, title: 'Sector Alpha — Sensor Node', detail: 'Monitors viewport entry at selected threshold.' },
  { id: 2, title: 'Sector Beta — Telemetry Box', detail: 'Updates intersectionRatio live as you scroll.' },
  { id: 3, title: 'Sector Gamma — Relay Beacon', detail: 'Tracks whether the element is currently intersecting.' },
  { id: 4, title: 'Sector Delta — Archive Vault', detail: 'Can be started or stopped on demand.' },
  { id: 5, title: 'Sector Epsilon — Deep Probe', detail: 'Useful for lazy loading, scroll spies, or animations.' },
]

const visibilityMap = ref(
  Object.fromEntries(
    items.map((item) => [
      item.id,
      { isIntersecting: false, ratio: 0, entriesCount: 0 },
    ])
  )
)

let observer = null

function stopObserver() {
  if (observer) {
    observer.disconnect()
    observer = null
  }
  isObserving.value = false
}

function runDemo() {
  error.value = null

  if (!isSupported) {
    error.value = 'Intersection Observer API is not supported in this browser.'
    return
  }

  const targets = cardRefs.value.filter(Boolean)
  if (!targets.length) {
    error.value = 'No target elements found to observe.'
    return
  }

  stopObserver()

  try {
    observer = new IntersectionObserver(
      (entries) => {
        const updatedEvents = []

        for (const entry of entries) {
          const id = Number(entry.target.dataset.id)
          const current = visibilityMap.value[id] || { entriesCount: 0 }
          const nextCount = current.entriesCount + 1

          visibilityMap.value[id] = {
            isIntersecting: entry.isIntersecting,
            ratio: Number(entry.intersectionRatio.toFixed(2)),
            entriesCount: nextCount,
          }

          updatedEvents.push({
            id,
            isIntersecting: entry.isIntersecting,
            intersectionRatio: Number(entry.intersectionRatio.toFixed(2)),
          })
        }

        const visibleIds = Object.entries(visibilityMap.value)
          .filter(([, state]) => state.isIntersecting)
          .map(([id]) => Number(id))

        result.value = {
          threshold: threshold.value,
          visibleIds,
          lastBatch: updatedEvents,
        }
      },
      {
        threshold: [0, Number(threshold.value), 1],
      }
    )

    targets.forEach((el) => observer.observe(el))
    isObserving.value = true

    result.value = {
      status: 'Observing active',
      threshold: threshold.value,
      observedCount: targets.length,
      visibleIds: [],
    }
  } catch (err) {
    error.value = err?.message || 'Failed to initialize IntersectionObserver.'
    isObserving.value = false
  }
}

onBeforeUnmount(() => {
  stopObserver()
})
</script>

<template>
  <div class="io-demo">
    <RouterLink class="page-switch" to="/">
      Rick and Morty Characters
    </RouterLink>

    <h1>My Web API Demo — Intersection Observer API</h1>
    <p>
      Asynchronously observes changes in the intersection of target elements with the viewport without
      manual scroll event listeners.
    </p>

    <div class="controls">
      <label>
        Threshold:
        <select v-model.number="threshold" :disabled="isObserving">
          <option :value="0">0 (any pixel visible)</option>
          <option :value="0.5">0.5 (50% visible)</option>
          <option :value="0.8">0.8 (80% visible)</option>
        </select>
      </label>

      <button type="button" @click="runDemo">
        {{ isObserving ? 'Restart Observer' : 'Run Demo' }}
      </button>

      <button type="button" :disabled="!isObserving" @click="stopObserver">
        Stop
      </button>
    </div>

    <div v-if="error" class="error-box" role="alert">
      <p>⚠️ {{ error }}</p>
    </div>

    <div v-if="result" class="result-box">
      <h2>Live Observer Output</h2>
      <pre>{{ JSON.stringify(result, null, 2) }}</pre>
    </div>

    <div class="scroll-container" aria-label="Scrollable observation targets">
      <article
        v-for="(item, index) in items"
        :key="item.id"
        :ref="(el) => { cardRefs[index] = el }"
        :data-id="item.id"
        class="observe-card"
        :class="{ active: visibilityMap[item.id]?.isIntersecting }"
      >
        <div class="card-header">
          <h3>{{ item.title }}</h3>
          <span class="badge">
            {{ visibilityMap[item.id]?.isIntersecting ? 'In View' : 'Out of View' }}
          </span>
        </div>
        <p>{{ item.detail }}</p>
        <small>
          Ratio: {{ visibilityMap[item.id]?.ratio ?? 0 }} | Updates: {{ visibilityMap[item.id]?.entriesCount ?? 0 }}
        </small>
      </article>
    </div>
  </div>
</template>
