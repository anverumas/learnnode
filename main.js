
import { createApp } from 'vue'
import App from './src/app.vue'
import './style.css'

createApp(App).mount('#app')
import IntersectionObserverDemo from './pages/IntersectionObserverDemo.vue'

const routes = [
  // ... existing routes ...
  {
    path: '/intersection-observer',
    component: IntersectionObserverDemo,
    name: 'Intersection Observer Demo',
  },
]