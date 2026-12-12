// React Flow scenario tree canvas: Dagre LR/RL layout, camera tracking, live drawing and controls.

import {
  Background,
  BackgroundVariant,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Columns2, List, Maximize2, Minus, Plus } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import type { Language } from '../../api/types'
import { COPY } from '../../i18n'
import type { Source } from '../../lib/citations'
import { leaves, type NodeOf, type Tree } from '../../lib/tree'
import { layoutTree } from './layout'
import { treeNodeTypes } from './nodes'
import './tree.css'

export interface TreeCanvasProps {
  tree: Tree
  language: Language
  activeSourceId?: string | null
  onSelectNode?: (nodeId: string) => void
  onOpenSource?: (source: Source) => void
  onToggleListView?: () => void
  onOpenCompare?: () => void
  renderLeafActions?: (node: NodeOf<'leaf'>) => ReactNode
  renderFindingActions?: (node: NodeOf<'finding'>) => ReactNode
  className?: string
}

function TreeCanvasInner({
  tree,
  language,
  activeSourceId,
  onSelectNode,
  onOpenSource,
  onToggleListView,
  onOpenCompare,
  renderLeafActions,
  renderFindingActions,
  className = '',
}: TreeCanvasProps) {
  const t = COPY[language]
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  const { fitView, setCenter, zoomIn, zoomOut, getZoom } = useReactFlow()

  const callbacks = useMemo(
    () => ({
      onSelectNode,
      onOpenSource,
      activeSourceId,
      renderLeafActions,
      renderFindingActions,
    }),
    [onSelectNode, onOpenSource, activeSourceId, renderLeafActions, renderFindingActions],
  )

  const { nodes, edges, positions } = useMemo(
    () => layoutTree(tree, language, callbacks),
    [tree, language, callbacks],
  )

  const leafCount = useMemo(() => leaves(tree).length, [tree])
  const nodeIds = useMemo(() => Object.keys(tree.nodes), [tree.nodes])

  // Camera tracking: fit on initial mount or language/tree switch, otherwise follow newest/active node.
  const prevTreeId = useRef<string | null>(null)
  const prevLang = useRef<Language | null>(null)
  const prevNodeCount = useRef<number>(0)

  useEffect(() => {
    const isInitialOrSwitch = prevTreeId.current !== tree.id || prevLang.current !== language
    const nodeAdded = nodeIds.length > prevNodeCount.current

    prevTreeId.current = tree.id
    prevLang.current = language
    prevNodeCount.current = nodeIds.length

    if (isInitialOrSwitch) {
      const id = window.requestAnimationFrame(() => {
        void fitView({ padding: 0.22, duration: 320, maxZoom: 1 })
      })
      return () => window.cancelAnimationFrame(id)
    }

    const targetId = nodeAdded ? nodeIds[nodeIds.length - 1] : tree.activeId
    const box = positions[targetId]
    if (!box) return

    const currentZoom = Math.min(Math.max(getZoom(), 0.72), 1.05)
    void setCenter(box.x + box.width / 2, box.y + box.height / 2, {
      zoom: currentZoom,
      duration: 360,
    })
  }, [tree.id, tree.activeId, language, nodeIds, positions, fitView, setCenter, getZoom])

  return (
    <div
      dir="ltr"
      className={`qanun-tree-flow bg-grid relative h-full w-full overflow-hidden ${className}`}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={treeNodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        minZoom={0.35}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
        fitView
        fitViewOptions={{ padding: 0.22, maxZoom: 1 }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.2}
          color="var(--color-border-strong)"
          style={{ opacity: 0.35 }}
        />

        {/* Top-start view & compare actions */}
        {(onToggleListView || onOpenCompare) && (
          <Panel position={language === 'ar' ? 'top-right' : 'top-left'}>
            <div dir={dir} lang={language} className="flex flex-wrap items-center gap-2">
              {onToggleListView && (
                <button
                  type="button"
                  onClick={onToggleListView}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-bg-elevated/95 px-3 text-caption font-medium text-fg shadow-card backdrop-blur-sm transition-colors duration-150 hover:border-border-strong hover:bg-bg-subtle"
                >
                  <List size={14} strokeWidth={1.8} aria-hidden />
                  <span>{t.tree.listView}</span>
                </button>
              )}

              {onOpenCompare && leafCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary-border bg-primary-tint/90 px-3 text-caption font-semibold text-primary shadow-card backdrop-blur-sm transition-colors duration-150 hover:bg-primary-tint"
                >
                  <Columns2 size={14} strokeWidth={1.8} aria-hidden />
                  <span>{t.tree.compareScenarios}</span>
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary-bg px-1.5 py-px text-[11px] font-semibold text-on-primary">
                    {leafCount}
                  </span>
                </button>
              )}
            </div>
          </Panel>
        )}

        {/* Bottom-start calm zoom & fit controls */}
        <Panel position={language === 'ar' ? 'bottom-right' : 'bottom-left'}>
          <div
            dir={dir}
            lang={language}
            className="flex items-center gap-1 rounded-lg border border-border bg-bg-elevated/95 p-1 shadow-card backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => void zoomOut({ duration: 200 })}
              aria-label={t.tree.zoomOut}
              title={t.tree.zoomOut}
              className="inline-flex size-7 items-center justify-center rounded-md text-fg-icon transition-colors hover:bg-bg-muted hover:text-fg"
            >
              <Minus size={14} strokeWidth={1.8} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => void zoomIn({ duration: 200 })}
              aria-label={t.tree.zoomIn}
              title={t.tree.zoomIn}
              className="inline-flex size-7 items-center justify-center rounded-md text-fg-icon transition-colors hover:bg-bg-muted hover:text-fg"
            >
              <Plus size={14} strokeWidth={1.8} aria-hidden />
            </button>
            <span className="mx-0.5 h-4 w-px bg-border" aria-hidden />
            <button
              type="button"
              onClick={() => void fitView({ padding: 0.22, duration: 280, maxZoom: 1 })}
              aria-label={t.tree.fitView}
              title={t.tree.fitView}
              className="inline-flex size-7 items-center justify-center rounded-md text-fg-icon transition-colors hover:bg-bg-muted hover:text-fg"
            >
              <Maximize2 size={13} strokeWidth={1.8} aria-hidden />
            </button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  )
}

export function TreeCanvas(props: TreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <TreeCanvasInner {...props} />
    </ReactFlowProvider>
  )
}
