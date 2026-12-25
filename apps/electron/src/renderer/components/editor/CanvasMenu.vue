<script setup lang="ts">
import { Focus } from '@lucide/vue'
import { useGraphEditorContext } from '~/composables/useEditor'
import { menuIconClass, menuItemClass, menuItemIdleClass } from '~/utils/editorUi'

const editor = useGraphEditorContext()
</script>

<template>
    <!-- Canvas right-click menu -->
    <UiMenu :open="editor.canvasMenu.open" :x="editor.canvasMenu.x" :y="editor.canvasMenu.y" width="w-[230px]"
        appearance="canvas" @close="editor.closeMenus">
        <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.addNodeAt(editor.canvasMenu.x, editor.canvasMenu.y)">
            <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14" />
            </svg>
            Add node here
        </button>

        <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.autoArrange()">
            <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            Arrange ({{ editor.layoutMode }})
        </button>

        <button v-if="editor.focusedBranchId" :class="[menuItemClass, menuItemIdleClass]" @click="editor.clearBranchFocus">
            <Focus :class="menuIconClass" :stroke-width="1.8" />
            Show full mind map
        </button>

        <button :class="[menuItemClass, menuItemIdleClass]" @click="editor.fitView(); editor.closeMenus()">
            <svg :class="menuIconClass" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            Fit to view
        </button>
    </UiMenu>
</template>
