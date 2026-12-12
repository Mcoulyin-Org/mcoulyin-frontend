// Automatic Dagre layout for the scenario tree: LR in French, RL in Arabic.
// Converts the pure Tree model into positioned React Flow nodes and edges with active-path highlighting.

import dagre from '@dagrejs/dagre'
import { type Edge, MarkerType, type Node } from '@xyflow/react'
import type { Language } from '../../api/types'
import { activePath, children, type Tree, type TreeNode } from '../../lib/tree'
import type { FlowNodeData, TreeNodeCallbacks } from './nodes'

interface NodeDimensions {
  width: number
  height: number
}

function estimateDimensions(node: TreeNode): NodeDimensions {
  switch (node.kind) {
    case 'root':
      return { width: 260, height: 116 }
    case 'question': {
      const hasCitations =
        node.status === 'ready' && node.data !== null && node.data.citations.length > 0
      return { width: 272, height: hasCitations ? 168 : 138 }
    }
    case 'answer':
      return { width: 176, height: 44 }
    case 'leaf':
      return { width: 308, height: node.status === 'pending' ? 164 : 210 }
    case 'finding':
      return { width: 284, height: 176 }
  }
}

export interface LayoutResult {
  nodes: Node<FlowNodeData>[]
  edges: Edge[]
  positions: Record<string, { x: number; y: number; width: number; height: number }>
}

export function layoutTree(
  tree: Tree,
  language: Language,
  callbacks: TreeNodeCallbacks,
  /** Sizes React Flow measured, by node id: they replace the estimates once known. */
  measured: Record<string, NodeDimensions> = {},
): LayoutResult {
  const graph = new dagre.graphlib.Graph()
  graph.setDefaultEdgeLabel(() => ({}))
  graph.setGraph({
    rankdir: language === 'ar' ? 'RL' : 'LR',
    nodesep: 42,
    ranksep: 64,
    marginx: 32,
    marginy: 32,
  })

  const allNodes = Object.values(tree.nodes)
  const dims = new Map<string, NodeDimensions>()

  for (const node of allNodes) {
    const size = measured[node.id] ?? estimateDimensions(node)
    dims.set(node.id, size)
    graph.setNode(node.id, { width: size.width, height: size.height })
  }

  for (const node of allNodes) {
    if (node.parentId && tree.nodes[node.parentId]) {
      graph.setEdge(node.parentId, node.id)
    }
  }

  dagre.layout(graph)

  const onActivePath = activePath(tree)
  const hasMultipleBranches = allNodes.some((n) => children(tree, n.id).length > 1)
  const positions: LayoutResult['positions'] = {}

  const nodes: Node<FlowNodeData>[] = allNodes.map((treeNode) => {
    const pos = graph.node(treeNode.id)
    const size = dims.get(treeNode.id) ?? { width: 260, height: 120 }
    const x = (pos?.x ?? 0) - size.width / 2
    const y = (pos?.y ?? 0) - size.height / 2
    positions[treeNode.id] = { x, y, width: size.width, height: size.height }

    const isActive = treeNode.id === tree.activeId
    const isOnActivePath = onActivePath.has(treeNode.id)
    const isDimmed = hasMultipleBranches && !isOnActivePath
    const branchCount = treeNode.kind === 'question' ? children(tree, treeNode.id).length : 0

    return {
      id: treeNode.id,
      type: treeNode.kind,
      position: { x, y },
      selected: isActive,
      draggable: false,
      selectable: true,
      data: {
        treeNode,
        language,
        isActive,
        isOnActivePath,
        isDimmed,
        branchCount,
        callbacks,
      },
    }
  })

  const edges: Edge[] = []
  for (const treeNode of allNodes) {
    if (!treeNode.parentId || !tree.nodes[treeNode.parentId]) continue
    const isPending = treeNode.status === 'pending'
    const isOnActivePath = onActivePath.has(treeNode.id) && onActivePath.has(treeNode.parentId)
    const className = isPending
      ? 'qanun-edge-pending'
      : isOnActivePath
        ? 'qanun-edge-active'
        : 'qanun-edge-dimmed'

    edges.push({
      id: `${treeNode.parentId}->${treeNode.id}`,
      source: treeNode.parentId,
      target: treeNode.id,
      type: 'smoothstep',
      animated: isPending,
      className,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: isOnActivePath || isPending ? 'var(--color-primary)' : 'var(--color-border-strong)',
      },
    })
  }

  return { nodes, edges, positions }
}
