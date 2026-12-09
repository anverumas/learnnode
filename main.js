
import { createApp, h } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import App from './src/app.vue'
import IntersectionObserverDemo from './src/pages/IntersectionObserverDemo.vue'
import './style.css'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: App },
    {
      path: '/intersection-observer',
      component: IntersectionObserverDemo,
      name: 'intersection-observer',
    },
  ],
})

const Root = {
  render: () => h(RouterView),
}

createApp(Root).use(router).mount('#app')