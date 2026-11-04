import { apiClient } from '@/services/api/client';

// ── DTOs ──────────────────────────────────────────────────────────────────────

export interface TrainingTypeDto {
  id: number; name: string;
}

export interface TrainingVenueDto {
  id: number; name: string;
}

export interface TrainingNeedDto {
  id: number; name: string;
}

export interface TrainingInstituteDto {
  id: number; name: string; countryId: number | null; countryName: string | null;
}

export interface TrainingSubjectDto {
  id: number; name: string;
}

export interface TrainingCourseTypeDto {
  id: number; name: string;
}

export interface TrainingResourcePersonDto {
  id: number; name: string;
}

export interface TrainingCourseExpenseItemDto {
  id: number; expense: string; amount: number; perHead: boolean;
}

export interface TrainingCourseDto {
  id: number; name: string; description: string | null;
  typeId: number | null; typeName: string | null;
  dressCode: string | null;
  resourcePersonId: number | null; resourcePersonName: string | null;
  trainingNeedId: number | null; trainingNeedName: string | null;
  expenseItems: TrainingCourseExpenseItemDto[];
}

export interface TrainingProgramParticipantDto {
  id: number; employeeId: number; employeeName: string;
}

export interface TrainingProgramSessionDto {
  id: number; date: string; venue: string | null; startTime: string | null; endTime: string | null;
}

export interface TrainingProgramDto {
  id: number; name: string;
  courseId: number | null; courseName: string | null;
  registrationCutOffDate: string | null;
  startDate: string | null; endDate: string | null;
  participants: TrainingProgramParticipantDto[];
  sessions: TrainingProgramSessionDto[];
}

export interface TrainingNeedApplicationDto {
  id: number; employeeId: number; employeeName: string; fullName: string;
  trainingNeedId: number | null; trainingNeedName: string | null;
  objective: string | null; approvedByName: string | null; approvedDate: string | null;
}

// ── Training Types ────────────────────────────────────────────────────────────
export const getTrainingTypes = () =>
  apiClient.get<TrainingTypeDto[]>('/training/types').then(r => r.data);
export const createTrainingType = (data: object) =>
  apiClient.post('/training/types', data).then(r => r.data);
export const updateTrainingType = (id: number, data: object) =>
  apiClient.put(`/training/types/${id}`, data);
export const deleteTrainingType = (id: number) =>
  apiClient.delete(`/training/types/${id}`);

// ── Venues ────────────────────────────────────────────────────────────────────
export const getTrainingVenues = () =>
  apiClient.get<TrainingVenueDto[]>('/training/venues').then(r => r.data);
export const createTrainingVenue = (data: object) =>
  apiClient.post('/training/venues', data).then(r => r.data);
export const updateTrainingVenue = (id: number, data: object) =>
  apiClient.put(`/training/venues/${id}`, data);
export const deleteTrainingVenue = (id: number) =>
  apiClient.delete(`/training/venues/${id}`);

// ── Training Needs ────────────────────────────────────────────────────────────
export const getTrainingNeeds = () =>
  apiClient.get<TrainingNeedDto[]>('/training/needs').then(r => r.data);
export const createTrainingNeed = (data: object) =>
  apiClient.post('/training/needs', data).then(r => r.data);
export const updateTrainingNeed = (id: number, data: object) =>
  apiClient.put(`/training/needs/${id}`, data);
export const deleteTrainingNeed = (id: number) =>
  apiClient.delete(`/training/needs/${id}`);

// ── Institutes ────────────────────────────────────────────────────────────────
export const getTrainingInstitutes = () =>
  apiClient.get<TrainingInstituteDto[]>('/training/institutes').then(r => r.data);
export const createTrainingInstitute = (data: object) =>
  apiClient.post('/training/institutes', data).then(r => r.data);
export const updateTrainingInstitute = (id: number, data: object) =>
  apiClient.put(`/training/institutes/${id}`, data);
export const deleteTrainingInstitute = (id: number) =>
  apiClient.delete(`/training/institutes/${id}`);

// ── Subjects ──────────────────────────────────────────────────────────────────
export const getTrainingSubjects = () =>
  apiClient.get<TrainingSubjectDto[]>('/training/subjects').then(r => r.data);
export const createTrainingSubject = (data: object) =>
  apiClient.post('/training/subjects', data).then(r => r.data);
export const updateTrainingSubject = (id: number, data: object) =>
  apiClient.put(`/training/subjects/${id}`, data);
export const deleteTrainingSubject = (id: number) =>
  apiClient.delete(`/training/subjects/${id}`);

// ── Course Types ──────────────────────────────────────────────────────────────
export const getTrainingCourseTypes = () =>
  apiClient.get<TrainingCourseTypeDto[]>('/training/course-types').then(r => r.data);
export const createTrainingCourseType = (data: object) =>
  apiClient.post('/training/course-types', data).then(r => r.data);
export const updateTrainingCourseType = (id: number, data: object) =>
  apiClient.put(`/training/course-types/${id}`, data);
export const deleteTrainingCourseType = (id: number) =>
  apiClient.delete(`/training/course-types/${id}`);

// ── Resource Persons ──────────────────────────────────────────────────────────
export const getTrainingResourcePersons = () =>
  apiClient.get<TrainingResourcePersonDto[]>('/training/resource-persons').then(r => r.data);
export const createTrainingResourcePerson = (data: object) =>
  apiClient.post('/training/resource-persons', data).then(r => r.data);
export const updateTrainingResourcePerson = (id: number, data: object) =>
  apiClient.put(`/training/resource-persons/${id}`, data);
export const deleteTrainingResourcePerson = (id: number) =>
  apiClient.delete(`/training/resource-persons/${id}`);

// ── Courses ───────────────────────────────────────────────────────────────────
export const getTrainingCourses = () =>
  apiClient.get<TrainingCourseDto[]>('/training/courses').then(r => r.data);
export const getTrainingCourseById = (id: number) =>
  apiClient.get<TrainingCourseDto>(`/training/courses/${id}`).then(r => r.data);
export const createTrainingCourse = (data: object) =>
  apiClient.post('/training/courses', data).then(r => r.data);
export const updateTrainingCourse = (id: number, data: object) =>
  apiClient.put(`/training/courses/${id}`, data);
export const deleteTrainingCourse = (id: number) =>
  apiClient.delete(`/training/courses/${id}`);

// ── Programs ──────────────────────────────────────────────────────────────────
export const getTrainingPrograms = () =>
  apiClient.get<TrainingProgramDto[]>('/training/programs').then(r => r.data);
export const getTrainingProgramById = (id: number) =>
  apiClient.get<TrainingProgramDto>(`/training/programs/${id}`).then(r => r.data);
export const createTrainingProgram = (data: object) =>
  apiClient.post('/training/programs', data).then(r => r.data);
export const updateTrainingProgram = (id: number, data: object) =>
  apiClient.put(`/training/programs/${id}`, data);
export const deleteTrainingProgram = (id: number) =>
  apiClient.delete(`/training/programs/${id}`);

// ── Training Need Applications ────────────────────────────────────────────────
export const getTrainingNeedApplications = () =>
  apiClient.get<TrainingNeedApplicationDto[]>('/training/need-applications').then(r => r.data);
export const createTrainingNeedApplication = (data: object) =>
  apiClient.post('/training/need-applications', data).then(r => r.data);
export const updateTrainingNeedApplication = (id: number, data: object) =>
  apiClient.put(`/training/need-applications/${id}`, data);
export const deleteTrainingNeedApplication = (id: number) =>
  apiClient.delete(`/training/need-applications/${id}`);
