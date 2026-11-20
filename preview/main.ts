import { createApp } from 'vue'
import Workbench from './Workbench.vue'
import ComponentReview from './ComponentReview.vue'
import { reviewItems } from './review-catalog'
import '../src/styles/index.css'
import './workbench.css'
import './review.css'

const key = new URLSearchParams(location.search).get('component')
const item = reviewItems.find(([id]) => id === key) ?? reviewItems[0]
const app = key ? createApp(ComponentReview, { item }) : createApp(Workbench)
app.mount('#app')
