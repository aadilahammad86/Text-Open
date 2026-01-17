import { createApp } from 'vue'
import './style.css'
import './monaco-setup'
import App from './App.vue'
import MarkdownPreview from './windows/MarkdownPreview.vue'
import DiffView from './windows/DiffView.vue'

let rootComponent = App
const hash = window.location.hash

if (hash === '#preview') {
    rootComponent = MarkdownPreview
} else if (hash === '#diff') {
    rootComponent = DiffView
}

createApp(rootComponent).mount('#app')
