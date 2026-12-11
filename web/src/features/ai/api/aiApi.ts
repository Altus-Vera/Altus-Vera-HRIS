import { apiClient } from '@/services/api/client'

export interface ChatTurn { role: 'user' | 'assistant'; content: string }

export const getAiStatus = () => apiClient.get<{ enabled: boolean }>('/ai/status').then(r => r.data)
export const askAssistant = (question: string, history: ChatTurn[]) =>
  apiClient.post<{ answer: string; toolsUsed: string[] }>('/ai/assistant', { question, history }).then(r => r.data)

export interface RiskRow {
  employeeId: number; staffNo: string; name: string; designation: string | null; company: string | null
  score: number; level: 'High' | 'Medium' | 'Low'; reasons: string[]
}
export const getAttritionRisk = (companyId?: number) =>
  apiClient.get<RiskRow[]>('/ai/attrition-risk', { params: { companyId } }).then(r => r.data)

export interface LetterInput { type: string; staffNo: number; details?: string; effectiveDate?: string; newSalary?: number; aiInstructions?: string }
export const getLetterTypes = () => apiClient.get<{ key: string; label: string }[]>('/ai/letter-types').then(r => r.data)
export const draftLetter = (d: LetterInput) => apiClient.post<{ title: string; text: string; ai: boolean }>('/ai/letters', d).then(r => r.data)
