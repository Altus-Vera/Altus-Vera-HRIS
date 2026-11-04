﻿import { useQuery } from '@tanstack/react-query'
import { orgUnitApi, type OrgUnitTreeNode } from '@/services/api/organizationApi'

function OrgNode({ node, depth = 0 }: { node: OrgUnitTreeNode; depth?: number }) {
  const colors = [
    'bg-brand-600 border-brand-500',
    'bg-navy-700 border-navy-600',
    'bg-navy-800 border-navy-700',
  ]
  const color = colors[Math.min(depth, colors.length - 1)]

  return (
    <div className="flex flex-col items-center">
      {/* Node box */}
      <div className={`${color} border rounded-lg px-4 py-2.5 text-center min-w-[120px] max-w-[160px] shadow`}>
        <p className="text-white text-xs font-semibold truncate" title={node.name}>{node.name}</p>
        <p className="text-slate-300 text-xs">{node.abbreviation}</p>
        {node.levelName && <p className="text-slate-400 text-[10px] mt-0.5">{node.levelName}</p>}
      </div>

      {/* Children */}
      {node.children.length > 0 && (
        <div className="flex flex-col items-center">
          {/* Vertical line down */}
          <div className="w-px h-5 bg-slate-600" />
          {/* Horizontal bar + children */}
          <div className="flex items-start gap-0">
            {node.children.map((child, i) => (
              <div key={child.id} className="flex flex-col items-center px-3">
                {/* Connector line up */}
                <div className="w-px h-5 bg-slate-600" />
                <OrgNode node={child} depth={depth + 1} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function OrgChartTab() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['org-unit-tree'],
    queryFn: orgUnitApi.getTree,
  })

  if (isLoading) return <div className="text-slate-400 text-sm py-10 text-center">Loading chart...</div>
  if (data.length === 0) return <div className="text-slate-500 text-sm py-10 text-center">No org units defined yet.</div>

  return (
    <div className="bg-navy-900 rounded-xl border border-navy-700 p-6">
      <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-6">Organization Hierarchy</h2>
      <div className="overflow-auto">
        <div className="flex justify-center gap-8 pb-6" style={{ minWidth: 'max-content' }}>
          {data.map(root => (
            <OrgNode key={root.id} node={root} depth={0} />
          ))}
        </div>
      </div>
    </div>
  )
}

