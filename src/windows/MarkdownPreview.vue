<script setup>
import { ref, onMounted } from 'vue'
import MarkdownIt from 'markdown-it'
import 'github-markdown-css/github-markdown.css'

const md = new MarkdownIt()
const content = ref('# Loading...')

onMounted(() => {
  // Listen for content from main process (IPC)
  if (window.electronAPI && window.electronAPI.onUpdateContent) {
     window.electronAPI.onUpdateContent((_event, newContent) => {
       content.value = md.render(newContent)
       
       // Wait for DOM update then resize
       setTimeout(() => {
          const body = document.body;
          const html = document.documentElement;
          
          // Calculate width to fit content (e.g. wide tables/code), with a min of 800
          const contentWidth = Math.max(body.scrollWidth, html.scrollWidth, 800);
          
          // Keep current height
          const currentHeight = window.innerHeight;
          
          if (window.electronAPI.resizeWindow) {
              window.electronAPI.resizeWindow(contentWidth + 20, currentHeight); 
          }
       }, 100)
     })
  } else {
     // Fallback / Test
     content.value = md.render('# Preview Mode\n\nWaiting for content...')
  }
})
</script>

<template>
  <div class="markdown-body" v-html="content"></div>
</template>

<style scoped>
.markdown-body {
  box-sizing: border-box;
  min-width: 200px;
  max-width: 980px;
  margin: 0 auto;
  padding: 45px;
  background-color: white; /* GitHub style is usually light, but we can adapt */
  border-radius: 4px; /* Optional helper */
}

@media (prefers-color-scheme: dark) {
  .markdown-body {
     background-color: #0d1117;
     color: #c9d1d9;
  }
}
</style>
