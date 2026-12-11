import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/api/client'
import { useAuthStore } from '@/store/authStore'

export type AccessAction = 'view' | 'add' | 'edit' | 'delete' | 'approve'
export interface AccessSummary {
  role: string | null
  superUser: boolean
  scope: 'All' | 'Company' | 'Department' | 'DirectReports' | 'Self'
  fieldGroups: string[]
  employeeId: number | null
  modules: Record<string, AccessAction[]>
}

/** The signed-in user's role matrix, used to show only the menus and actions they may use. */
export function useAccess() {
  const token = useAuthStore(s => s.token)
  const q = useQuery({
    queryKey: ['access', token],
    queryFn: () => apiClient.get<AccessSummary>('/access').then(r => r.data),
    enabled: !!token,
    staleTime: 60_000,
  })
  const can = (module: string, action: AccessAction = 'view') =>
    !!q.data && (q.data.superUser || !!q.data.modules[module]?.includes(action))
  return { access: q.data, isLoading: q.isLoading, can }
}
