import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ChevronDown, Users } from 'lucide-react';
import { employeeApi, EmployeeListDto } from '../api/employeeApi';
import { apiClient } from '@/services/api/client';

interface HierarchyNode {
  id: number;
  staffNo: number;
  nameWithInitials: string;
  fullName: string;
  designationTitle: string | null;
  orgUnitName: string | null;
  supervisorId: number | null;
  children: HierarchyNode[];
}

const getEmployeesWithSupervisors = () =>
  apiClient.get<(EmployeeListDto & { supervisorId: number | null })[]>('/employees?includeSupervisor=true').then(r => r.data);

function buildTree(employees: (EmployeeListDto & { supervisorId: number | null })[]): HierarchyNode[] {
  const nodeMap = new Map<number, HierarchyNode>();
  employees.forEach(e => {
    nodeMap.set(e.id, { ...e, supervisorId: (e as any).supervisorId ?? null, children: [] });
  });
  const roots: HierarchyNode[] = [];
  nodeMap.forEach(node => {
    if (node.supervisorId && nodeMap.has(node.supervisorId)) {
      nodeMap.get(node.supervisorId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function TreeNode({ node, depth }: { node: HierarchyNode; depth: number }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children.length > 0;
  const indentPx = depth * 24;

  return (
    <div>
      <div
        className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-surface-hover cursor-pointer group"
        style={{ paddingLeft: `${indentPx + 12}px` }}
        onClick={() => hasChildren && setExpanded(v => !v)}
      >
        <div className="w-5 flex items-center justify-center shrink-0">
          {hasChildren ? (
            expanded
              ? <ChevronDown size={14} className="text-muted" />
              : <ChevronRight size={14} className="text-muted" />
          ) : (
            <span className="w-1 h-1 rounded-full bg-line-strong block" />
          )}
        </div>
        <div className="w-7 h-7 rounded-full bg-primary-soft border border-primary/40 flex items-center justify-center shrink-0">
          <span className="text-xs font-bold text-primary">
            {node.nameWithInitials?.[0]?.toUpperCase() ?? '?'}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-heading truncate">{node.nameWithInitials}</p>
          <p className="text-xs text-muted truncate">{node.designationTitle ?? 'No designation'} · {node.orgUnitName ?? '—'}</p>
        </div>
        {hasChildren && (
          <span className="text-xs text-muted shrink-0">{node.children.length} direct</span>
        )}
      </div>
      {expanded && hasChildren && (
        <div className="relative">
          <div
            className="absolute top-0 bottom-0 border-l border-line"
            style={{ left: `${indentPx + 23}px` }}
          />
          {node.children.map(child => (
            <TreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ReportingHierarchyPage() {
  const [search, setSearch] = useState('');
  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees-hierarchy'],
    queryFn: () => employeeApi.getAll(),
  });

  const { data: empWithSupervisors = [] } = useQuery({
    queryKey: ['employees-supervisors'],
    queryFn: getEmployeesWithSupervisors,
  });

  const source = empWithSupervisors.length > 0 ? empWithSupervisors : employees.map(e => ({ ...e, supervisorId: null }));

  const filtered = useMemo(() => {
    if (!search) return source;
    const q = search.toLowerCase();
    return source.filter(e =>
      e.nameWithInitials.toLowerCase().includes(q) ||
      e.fullName.toLowerCase().includes(q) ||
      (e.designationTitle ?? '').toLowerCase().includes(q)
    );
  }, [source, search]);

  const tree = useMemo(() => buildTree(filtered as (EmployeeListDto & { supervisorId: number | null })[]), [filtered]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted text-sm">Loading hierarchy…</div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users size={20} className="text-primary" />
          <h1 className="text-xl font-semibold text-heading">Reporting Hierarchy</h1>
        </div>
        <input
          className="form-control w-64"
          placeholder="Search employees…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card p-4">
        {tree.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted text-sm">
            {search ? 'No employees match your search.' : 'No employees found.'}
          </div>
        ) : (
          <div className="space-y-0.5">
            {tree.map(node => (
              <TreeNode key={node.id} node={node} depth={0} />
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-muted">
        Showing {employees.length} employees · Click a node to expand/collapse · Tree built from supervisor assignments
      </p>
    </div>
  );
}
