import { apiClient } from '@/services/api/client'

const P = '/performance'

export interface PerformanceScaleValueDto { id: number; value: number; label: string }
export interface PerformanceScaleDto { id: number; name: string; values: PerformanceScaleValueDto[] }
export interface CompetencyGroupDto { id: number; name: string; description: string }
export interface CompetencyAreaDto { id: number; name: string; description: string; competencyGroupId: number; competencyGroupName: string }
export interface CompetencyScaleValueDto { id: number; value: number; label: string; description: string }
export interface CompetencyDto { id: number; name: string; description: string; competencyAreaId: number; competencyAreaName: string; performanceScaleId: number; performanceScaleName: string; scaleValues: CompetencyScaleValueDto[] }
export interface ProficiencyProfileCompetencyDto { id: number; competencyId: number; competencyName: string; competencyScaleName: string; competencyScaleValue: string }
export interface ProficiencyProfileDto { id: number; name: string; designationId: number; designationName: string; description: string; competencies: ProficiencyProfileCompetencyDto[] }
export interface PerformanceEvaluationStageDto { id: number; name: string; startDate: string; endDate: string; order: number }
export interface PerformanceEvaluationDto {
  id: number; name: string; description: string; year: number; startDate: string; endDate: string;
  evaluationMethod: string; selfWeightage: number; supervisorWeightage: number; peerWeightage: number; subordinateWeightage: number;
  employees: { id: number; employeeId: number; employeeName: string; employeeNo: string }[];
  stages: PerformanceEvaluationStageDto[]
}
export interface GoalGroupDto { id: number; name: string }
export interface GoalProposalItemDto { id: number; goalGroupId: number; goalGroupName: string; description: string; weight: number }
export interface GoalProposalDto { id: number; performanceEvaluationId: number; performanceEvaluationName: string; employeeId: number; employeeName: string; employeeNo: string; from: string; to: string; items: GoalProposalItemDto[] }
export interface AssessmentSheetDto { id: number; performanceEvaluationId: number; performanceEvaluationName: string; performanceEvaluationStageId: number; stageName: string; employeeId: number; employeeName: string; employeeNo: string }

export const getPerformanceScales = () => apiClient.get<PerformanceScaleDto[]>(`${P}/scales`).then(r => r.data)
export const createPerformanceScale = (d: Omit<PerformanceScaleDto, 'id'>) => apiClient.post(`${P}/scales`, d)
export const updatePerformanceScale = (id: number, d: Omit<PerformanceScaleDto, 'id'>) => apiClient.put(`${P}/scales/${id}`, d)
export const deletePerformanceScale = (id: number) => apiClient.delete(`${P}/scales/${id}`)

export const getCompetencyGroups = () => apiClient.get<CompetencyGroupDto[]>(`${P}/competency-groups`).then(r => r.data)
export const createCompetencyGroup = (d: Omit<CompetencyGroupDto, 'id'>) => apiClient.post(`${P}/competency-groups`, d)
export const updateCompetencyGroup = (id: number, d: Omit<CompetencyGroupDto, 'id'>) => apiClient.put(`${P}/competency-groups/${id}`, d)
export const deleteCompetencyGroup = (id: number) => apiClient.delete(`${P}/competency-groups/${id}`)

export const getCompetencyAreas = () => apiClient.get<CompetencyAreaDto[]>(`${P}/competency-areas`).then(r => r.data)
export const createCompetencyArea = (d: Omit<CompetencyAreaDto, 'id' | 'competencyGroupName'>) => apiClient.post(`${P}/competency-areas`, d)
export const updateCompetencyArea = (id: number, d: Omit<CompetencyAreaDto, 'id' | 'competencyGroupName'>) => apiClient.put(`${P}/competency-areas/${id}`, d)
export const deleteCompetencyArea = (id: number) => apiClient.delete(`${P}/competency-areas/${id}`)

export const getCompetencies = () => apiClient.get<CompetencyDto[]>(`${P}/competencies`).then(r => r.data)
export const createCompetency = (d: object) => apiClient.post(`${P}/competencies`, d)
export const updateCompetency = (id: number, d: object) => apiClient.put(`${P}/competencies/${id}`, d)
export const deleteCompetency = (id: number) => apiClient.delete(`${P}/competencies/${id}`)

export const getProficiencyProfiles = () => apiClient.get<ProficiencyProfileDto[]>(`${P}/proficiency-profiles`).then(r => r.data)
export const createProficiencyProfile = (d: object) => apiClient.post(`${P}/proficiency-profiles`, d)
export const updateProficiencyProfile = (id: number, d: object) => apiClient.put(`${P}/proficiency-profiles/${id}`, d)
export const deleteProficiencyProfile = (id: number) => apiClient.delete(`${P}/proficiency-profiles/${id}`)

export const getPerformanceEvaluations = () => apiClient.get<PerformanceEvaluationDto[]>(`${P}/evaluations`).then(r => r.data)
export const createPerformanceEvaluation = (d: object) => apiClient.post(`${P}/evaluations`, d)
export const updatePerformanceEvaluation = (id: number, d: object) => apiClient.put(`${P}/evaluations/${id}`, d)
export const deletePerformanceEvaluation = (id: number) => apiClient.delete(`${P}/evaluations/${id}`)

export const getGoalGroups = () => apiClient.get<GoalGroupDto[]>(`${P}/goal-groups`).then(r => r.data)
export const createGoalGroup = (d: Omit<GoalGroupDto, 'id'>) => apiClient.post(`${P}/goal-groups`, d)
export const updateGoalGroup = (id: number, d: Omit<GoalGroupDto, 'id'>) => apiClient.put(`${P}/goal-groups/${id}`, d)
export const deleteGoalGroup = (id: number) => apiClient.delete(`${P}/goal-groups/${id}`)

export const getGoalProposals = () => apiClient.get<GoalProposalDto[]>(`${P}/goal-proposals`).then(r => r.data)
export const createGoalProposal = (d: object) => apiClient.post(`${P}/goal-proposals`, d)
export const updateGoalProposal = (id: number, d: object) => apiClient.put(`${P}/goal-proposals/${id}`, d)
export const deleteGoalProposal = (id: number) => apiClient.delete(`${P}/goal-proposals/${id}`)

export const getAssessmentSheets = () => apiClient.get<AssessmentSheetDto[]>(`${P}/assessment-sheets`).then(r => r.data)
export const createAssessmentSheet = (d: object) => apiClient.post(`${P}/assessment-sheets`, d)
export const updateAssessmentSheet = (id: number, d: object) => apiClient.put(`${P}/assessment-sheets/${id}`, d)
export const deleteAssessmentSheet = (id: number) => apiClient.delete(`${P}/assessment-sheets/${id}`)
