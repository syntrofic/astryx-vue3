import { createApp } from 'vue'
import AgentReview from './AgentReview.vue'
import LegacyReview from './LegacyReview.vue'
import Workbench from './Workbench.vue'
import ComponentReview from './ComponentReview.vue'
import { reviewItems } from './review-catalog'
import '../src/styles/index.css'
import './workbench.css'
import './review.css'

const search = new URLSearchParams(location.search)
const key = search.get('component')
const agent = search.get('agent')
const legacy = search.get('legacy')
const item = reviewItems.find(([id]) => id === key) ?? reviewItems[0]
const app = legacy ? createApp(LegacyReview, { selected: legacy }) : agent ? createApp(AgentReview, { selected: agent }) : key ? createApp(ComponentReview, { item }) : createApp(Workbench)
app.mount('#app')
