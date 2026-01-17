<script setup>
defineProps({
  recentFiles: {
    type: Array, // Array of file objects { id, name, path, isDirty }
    default: () => []
  },
  currentFileId: {
    type: [String, Number],
    default: null
  }
})

const emit = defineEmits(['open-recent'])
</script>

<template>
  <div class="sidebar">
    <div class="sidebar-header">OPEN FILES</div>
    <ul class="file-list">
      <li 
        v-for="file in recentFiles" 
        :key="file.id" 
        @click="$emit('open-recent', file.id)"
        class="file-item"
        :class="{ active: currentFileId === file.id }"
        :title="file.path || 'Untitled'"
      >
        <div class="file-name">
          {{ file.name }}
          <span v-if="file.isDirty" class="dirty-dot">●</span>
          <span class="remove-btn" @click.stop="$emit('remove-recent', file.id)">×</span>
        </div>
        <div class="file-path">{{ file.path || 'Unsaved' }}</div>
      </li>
      <li v-if="recentFiles.length === 0" class="no-recent">
        No recent files
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sidebar {
  width: 250px;
  background-color: #252526;
  border-right: 1px solid #333;
  color: #ccc;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 10px 16px;
  font-size: 0.8em;
  font-weight: bold;
  text-transform: uppercase;
  color: #6f6f6f;
}

.file-list {
  list-style: none;
  padding: 0;
  margin: 0;
  overflow-y: auto;
}

.file-item {
  padding: 8px 16px;
  cursor: pointer;
  border-left: 2px solid transparent;
}

.file-item:hover {
  background-color: #2a2d2e;
  color: #fff;
}

.file-item.active {
  background-color: #37373d;
  color: #fff;
  border-left: 2px solid #007acc;
}

.file-name {
  font-size: 0.9em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dirty-dot {
  font-size: 1.2em;
  color: #ccc;
  margin-left: 6px;
  line-height: 1;
}

.remove-btn {
  font-size: 1.4em;
  color: #666;
  margin-left: 6px;
  line-height: 0.8;
  padding: 0 4px;
  border-radius: 4px;
  visibility: hidden;
}

.file-item:hover .remove-btn {
  visibility: visible;
}

.remove-btn:hover {
  background-color: #444;
  color: #fff;
}

.file-path {
  font-size: 0.7em;
  color: #6f6f6f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-recent {
  padding: 16px;
  text-align: center;
  font-size: 0.8em;
  font-style: italic;
  color: #555;
}
</style>
