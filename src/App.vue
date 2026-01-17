<script setup>
import { ref, onMounted, nextTick } from 'vue'
import CodeEditor from './components/CodeEditor.vue'
import Sidebar from './components/Sidebar.vue'

const code = ref('// Start typing here...\nconsole.log("Hello World")')
const language = ref('javascript')
const openFiles = ref([]) 
const activeFileId = ref(null)

// Computed for backward compatibility / ease of use
import { computed } from 'vue'
const activeFile = computed(() => openFiles.value.find(f => f.id === activeFileId.value))
const currentFilePath = computed(() => activeFile.value?.path)
const isDirty = computed(() => activeFile.value?.isDirty)
const savedContent = ref(code.value) // Still used? watch uses it? No, watch uses activeFile.originalContent
// We can keep savedContent ref just in case logic references it, but logic should be updated.

const languages = ['javascript', 'typescript', 'html', 'css', 'json', 'markdown']

const openPreview = () => {
  if (window.electronAPI) {
    window.electronAPI.openPreview(code.value)
  }
}

const openDiff = () => {
  if (window.electronAPI) {
    // Mock diff for now
    window.electronAPI.openDiff('// Original content\nconsole.log("Old World")', code.value)
  }
}

const isSwitching = ref(false)

const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

const switchToFile = async (id) => {
    console.log('Switching to file:', id)
    isSwitching.value = true
    try {
        const file = openFiles.value.find(f => f.id === id)
        if (!file) {
            console.error('File not found:', id)
            return
        }

        // Load content for NEW file if lazy loaded
        if (!file.content && file.path && window.electronAPI) {
            try {
                const result = await window.electronAPI.openFile(file.path)
                if (result && !result.error) {
                    file.content = result.content
                    file.originalContent = result.content
                }
            } catch (e) {
                console.error('Error loading file content:', e)
            }
        }
        
        activeFileId.value = id
        // Ensure activeFile computed is updated before setting code
        await nextTick()
        code.value = file.content || ''
    } catch (e) {
        console.error('Error in switchToFile:', e)
    } finally {
        // use nextTick again to ensure watcher doesn't fire on the change we just made? 
        // actually code.value change WILL fire watcher. We want that? 
        // If we set code.value, watcher fires. 
        // If isSwitching is true, watcher returns. 
        // So we update code.value, watcher ignored. 
        // Then we set isSwitching false. 
        // File content is now set correctly.
        // If user types, watcher fires, isSwitching false, updates file. Correct.
        await nextTick()
        isSwitching.value = false
    }
}

const handleOpen = async () => {
  if (window.electronAPI) {
      const result = await window.electronAPI.openFile()
      if (result) {
          // Check if already open
          const existing = openFiles.value.find(f => f.path === result.filePath)
          if (existing) {
              await switchToFile(existing.id)
              return
          }

          const newFile = {
              id: generateId(),
              name: result.filePath.split(/[\\/]/).pop(),
              path: result.filePath,
              content: result.content,
              originalContent: result.content,
              isDirty: false
          }
           openFiles.value.push(newFile)
           await switchToFile(newFile.id)
           // Sync to persistent store
           await window.electronAPI.getRecentFiles() 
      }
  }
}

const handleSave = async () => {
  if (window.electronAPI && activeFile.value) {
      if (!activeFile.value.path) {
          // Save As
          const path = await window.electronAPI.saveFile(code.value)
          if (path) {
              activeFile.value.path = path
              activeFile.value.name = path.split(/[\\/]/).pop()
              activeFile.value.originalContent = code.value
              activeFile.value.isDirty = false
              // Update persistent store list logic handled by main process addtorecent
          }
      } else {
           // Save existing
          const path = await window.electronAPI.saveFile(code.value)
           if (path) {
              activeFile.value.originalContent = code.value
              activeFile.value.isDirty = false
          }
      }
  }
}

const handleNew = () => {
    // Create new untitled tab
    const newFile = {
        id: generateId(),
        name: 'Untitled',
        path: null,
        content: '',
        originalContent: '',
        isDirty: false
    }
    openFiles.value.push(newFile)
    switchToFile(newFile.id)
}

const openRecent = async (id) => {
    await switchToFile(id)
}

const handleRemoveRecent = async (id) => {
    const file = openFiles.value.find(f => f.id === id)
    if (!file) return

    const removeFile = async () => {
        // Remove from list
        openFiles.value = openFiles.value.filter(f => f.id !== id)
        // If it was persistent, remove from electron-store
        if (file.path && window.electronAPI) {
            await window.electronAPI.removeFromRecent(file.path)
        }
        
        // If active, switch to another
        if (activeFileId.value === id) {
            if (openFiles.value.length > 0) {
                // Switch to the last one or previous
                await switchToFile(openFiles.value[openFiles.value.length - 1].id)
            } else {
                // No files left, create new untitled
                handleNew()
            }
        }
    }

    if (file.isDirty) {
         const { response } = await window.electronAPI.showMessageBox({
            type: 'warning',
            buttons: ['Save', 'Don\'t Save', 'Cancel'],
            title: 'Unsaved Changes',
            message: `Do you want to save changes to ${file.name}?`,
            detail: 'Your changes will be lost if you don\'t save them.'
        });

        if (response === 0) { // Save
             // Switch to it first to ensure save works on active? Or just save directly?
             // handleSave relies on activeFile. Set active temporarily or refactor save.
             // Simplest: just switch to it, save, then remove.
             await switchToFile(id)
             await handleSave()
             // If save successful (not cancelled), remove
             if (!file.isDirty) { 
                 await removeFile() 
             }
        } else if (response === 1) { // Don't Save
             await removeFile()
        }
    } else {
         // Should we confirm removing "Open" files? User asked for confirmation before.
         // "really do i want to close".
         const { response } = await window.electronAPI.showMessageBox({
            type: 'question',
            buttons: ['Close', 'Cancel'],
            title: 'Close File',
            message: `Close ${file.name}?`,
        });
        
        if (response === 0) {
             await removeFile()
        }
    }
}


import { watch } from 'vue'
watch(code, (newVal) => {
    if (isSwitching.value) return;
    
    if (activeFile.value) {
        activeFile.value.content = newVal
        activeFile.value.isDirty = newVal !== activeFile.value.originalContent
    }
})

onMounted(async () => {
    if (window.electronAPI) {
        // Load persistent paths
        const paths = await window.electronAPI.getRecentFiles()
        // Convert to file objects
        openFiles.value = paths.map((path) => ({
            id: generateId(), // Unique IDs
            name: path.split(/[\\/]/).pop(),
            path: path,
            content: '', // Lazy load
            originalContent: '',
            isDirty: false
        }))
        
        // Auto-load the first one if exists, else create Untitled
        if (openFiles.value.length > 0) {
            await switchToFile(openFiles.value[0].id)
        } else {
            handleNew()
        }
    } else {
        handleNew() 
    }
})

</script>

<template>
  <div class="app-container">
    <header class="toolbar">
      <div class="logo">
        <span class="app-name">Material Notepad</span>
        <span v-if="currentFilePath" class="file-info">
           — {{ currentFilePath.split(/[\\/]/).pop() }}
        </span>
        <span v-if="isDirty" class="dirty-indicator">●</span>
      </div>
      <div class="controls">
        <select v-model="language">
          <option v-for="lang in languages" :key="lang" :value="lang">
            {{ lang }}
          </option>
        </select>
        <button @click="handleNew">New</button>
        <button @click="handleOpen">Open</button>
        <button @click="handleSave">Save</button>
        <button @click="openDiff">Diff</button>
        <button @click="openPreview">Preview</button>
      </div>
    </header>
    <div class="main-layout">
       <Sidebar 
          :recentFiles="openFiles" 
          :currentFileId="activeFileId"
          @open-recent="openRecent" 
          @remove-recent="handleRemoveRecent"
       />
       <main class="editor-area">
          <CodeEditor v-model="code" :language="language" />
       </main>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #1e1e1e;
  color: #fff;
}

.main-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.toolbar {
  height: 48px;
  background-color: #252526;
  border-bottom: 1px solid #333;
  display: flex;
  align-items: center;
  padding: 0 16px;
  justify-content: space-between;
}

.logo {
  font-weight: bold;
  font-size: 1.1em;
  display: flex;
  align-items: center;
  gap: 8px;
}

.app-name {
  color: #fff;
}

.file-info {
  font-weight: normal;
  color: #aaa;
  font-size: 0.9em;
}

.dirty-indicator {
  font-size: 1.2em;
  color: #ccc; /* VS Code style is usually white/grey */
  line-height: 1;
}

.controls {
  display: flex;
  gap: 8px;
}

.editor-area {
  flex: 1;
  position: relative;
  overflow: hidden;
}

select {
  background: #333;
  color: white;
  border: 1px solid #444;
  padding: 4px 8px;
  border-radius: 4px;
}
</style>
