<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(defineProps<{
  actionWidth?: number
  radius?: number
}>(), {
  actionWidth: 76,
  radius: 0,
})

const emit = defineEmits<{
  delete: []
  open: []
}>()

const tx = ref(0)
const open = ref(false)
const dragging = ref(false)
const startX = ref(0)
const startY = ref(0)
const baseTx = ref(0)
const moved = ref(false)

function onPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  startX.value = e.clientX
  startY.value = e.clientY
  baseTx.value = open.value ? -props.actionWidth : 0
  moved.value = false
  dragging.value = true
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const dx = e.clientX - startX.value
  const dy = e.clientY - startY.value
  if (!moved.value && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
    moved.value = true
    if (Math.abs(dy) > Math.abs(dx)) { dragging.value = false; return }
  }
  if (moved.value) {
    tx.value = Math.min(0, Math.max(-props.actionWidth * 1.4, baseTx.value + dx))
  }
}

function onPointerUp() {
  if (!dragging.value) return
  if (moved.value) {
    const shouldOpen = tx.value < -props.actionWidth / 2
    open.value = shouldOpen
    tx.value = shouldOpen ? -props.actionWidth : 0
  }
  dragging.value = false
}

function handleClick(e: MouseEvent) {
  if (moved.value) { e.preventDefault(); e.stopPropagation(); return }
  if (open.value) { open.value = false; tx.value = 0; return }
  emit('open')
}

function handleDelete(e: MouseEvent) {
  e.stopPropagation()
  emit('delete')
}
</script>

<template>
  <div class="relative overflow-hidden" :style="{ borderRadius: `${radius}px` }">
    <button
      type="button"
      aria-label="Delete"
      class="absolute inset-y-0 right-0 flex items-center justify-center bg-(--danger) text-white text-sm font-medium"
      :style="{ width: `${actionWidth}px`, borderRadius: radius ? `0 ${radius}px ${radius}px 0` : '0' }"
      @click="handleDelete"
    >
      <slot name="action">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 7h16M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12"/>
        </svg>
      </slot>
    </button>

    <div
      class="touch-pan-y select-none bg-(--bg)"
      :class="!dragging && 'transition-transform duration-200 ease-[cubic-bezier(.2,.7,.3,1)]'"
      :style="{ transform: `translateX(${tx}px)` }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click="handleClick"
    >
      <slot />
    </div>
  </div>
</template>
