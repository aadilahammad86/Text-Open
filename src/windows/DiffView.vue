<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as monaco from 'monaco-editor'

const diffContainer = ref(null)
let diffEditor = null

onMounted(() => {
  if (diffContainer.value) {
    diffEditor = monaco.editor.createDiffEditor(diffContainer.value, {
      theme: 'vs-dark',
      automaticLayout: true
    })
    
    // Default empty models
    diffEditor.setModel({
      original: monaco.editor.createModel('Loading...', 'text/plain'),
      modified: monaco.editor.createModel('Loading...', 'text/plain')
    })
    
    // Listen for data
    if (window.electronAPI && window.electronAPI.onUpdateDiff) {
       window.electronAPI.onUpdateDiff((_event, original, modified) => {
         diffEditor.setModel({
            original: monaco.editor.createModel(original, 'javascript'), // TODO: infer lang
            modified: monaco.editor.createModel(modified, 'javascript')
         })
       })
    }
  }
})

onUnmounted(() => {
  if (diffEditor) {
    diffEditor.dispose()
  }
})
</script>

<template>
  <div ref="diffContainer" class="diff-container"></div>
</template>

<style scoped>
.diff-container {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
</style>
