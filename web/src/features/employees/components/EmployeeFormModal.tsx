import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from 'lucide-react'
import {
  employeeApi, CreateEmployeeRequest, UpdateEmployeeRequest,
  DependentDto, EmergencyContactDto, BankAccountDto, QualificationDto,
  ExperienceDto, ExpertiseDto, MembershipDto, AssetDto, MiscDto, AttachmentDto,
} from '../api/employeeApi'
import { gradeApi, departmentApi, lookupApi, occupationalGradeApi } from '../api/lookupApi'
import { apiClient } from '@/services/api/client'
import { getShifts } from '@/features/attendance/api/attendanceApi'
import { getPayGroups, getSalaryGrades } from '@/features/payroll/api/payrollApi'

interface SimpleOption { id: number; name: string }

// ── Constants ────────────────────────────────────────────────────────────────

const CALLING_TITLES    = ['Mr', 'Mrs', 'Miss', 'Dr', 'Rev', 'Prof']
const GENDERS           = ['Male', 'Female']
const MARITAL_STATUSES  = ['Single', 'Married', 'Divorced', 'Widowed']
const BLOOD_GROUPS      = ['OPositive', 'BPositive', 'APositive', 'ABPositive', 'ONegative', 'BNegative', 'ANegative', 'ABNegative']
const EMP_BASES         = ['Permanent', 'Contract', 'Casual']
const PROBATION_STATI   = ['Probation', 'Confirmed']
const STAFF_CATEGORIES  = ['OfficeStaff', 'Labourer', 'TemporaryLabourer', 'Rep']
const SHIFT_TYPES       = ['Shift', 'Roster']
const PUNCH_MODES       = ['LastOut', 'SpecificOut']
const PAYMENT_METHODS   = ['BankTransfer', 'Cash', 'Cheque']
const OT_METHODS        = ['Auto', 'Custom']
const EMP_STATUSES      = ['Active', 'Probation', 'Suspended', 'Resigned', 'Terminated', 'Retired']

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  employeeId: number | null
  onClose: () => void
  onSaved: () => void
}

// ── Blank form ────────────────────────────────────────────────────────────────

function blankForm(): Partial<UpdateEmployeeRequest> {
  return {
    isActive: true,
    fullName: '',
    nameWithInitials: '',
    callingTitle: 'Mr',
    callingName: '',
    dateOfBirth: '',
    gender: 'Male',
    maritalStatus: 'Single',
    workEmail: '',
    joinedDate: '',
    orgUnitId: 0,
    basis: 'Permanent',
    probationStatus: 'Probation',
    staffCategory: 'OfficeStaff',
    shiftType: 'Shift',
    punchMode: 'LastOut',
    isResigned: false,
    status: 'Probation',
    salaryMethod: 'ShopAndOffice',
    paymentMethod: 'BankTransfer',
    payOT: false,
    payEarlyOT: false,
    holidayOT: false,
    otMethod: 'Auto',
    customOTRate: false,
    deductLate: false,
    deductNoPay: false,
    flexiHours: false,
    payAsDailyWage: false,
    basicSalary: 0,
    epf: false,
    etf: false,
    payee: false,
    allowWebAccess: false,
  }
}

// ── Section accordion ─────────────────────────────────────────────────────────

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-line rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-subtle text-sm font-medium text-heading hover:bg-surface-hover transition-colors"
      >
        {title}
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && <div className="p-4 bg-surface space-y-3">{children}</div>}
    </div>
  )
}

// ── Field helpers ─────────────────────────────────────────────────────────────

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{children}</div>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="form-label">{label}</label>
      {children}
    </div>
  )
}

const inputCls = "form-control"
const selectCls = inputCls
const checkboxCls = "w-4 h-4 accent-primary"

function Input({ value, onChange, type = 'text', placeholder }: { value: string | number | undefined | null; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return <input type={type} className={inputCls} value={value ?? ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
}

function Select({ value, onChange, options }: { value: string | number | undefined | null; onChange: (v: string) => void; options: string[] }) {
  return (
    <select className={selectCls} value={value ?? ''} onChange={e => onChange(e.target.value)}>
      <option value="">— Select —</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-body cursor-pointer">
      <input type="checkbox" className={checkboxCls} checked={!!checked} onChange={e => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

function LookupSelect({ value, onChange, options, placeholder = '— Select —' }: {
  value: number | null | undefined
  onChange: (v: number | null) => void
  options: SimpleOption[]
  placeholder?: string
}) {
  return (
    <select className={selectCls} value={value ?? ''} onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  )
}

// ── Sub-table helpers ─────────────────────────────────────────────────────────

const tbtnCls = "btn btn-sm"
const addBtnCls = `${tbtnCls} btn-primary`
const editBtnCls = `${tbtnCls} btn-secondary`
const delBtnCls  = `${tbtnCls} bg-danger-soft text-danger hover:brightness-95`

function SubTableRow({ children, onEdit, onDelete }: { children: React.ReactNode; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded bg-subtle border border-line text-sm text-body">
      <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-2 min-w-0">{children}</div>
      <div className="flex gap-1 shrink-0">
        <button type="button" className={editBtnCls} onClick={onEdit}><Pencil size={12} /></button>
        <button type="button" className={delBtnCls} onClick={onDelete}><Trash2 size={12} /></button>
      </div>
    </div>
  )
}

function SubCell({ label, value }: { label?: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      {label && <span className="text-xs text-muted block">{label}</span>}
      <span className="truncate block">{value ?? '—'}</span>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function EmployeeFormModal({ employeeId, onClose, onSaved }: Props) {
  const isEdit = employeeId !== null
  const qc = useQueryClient()

  const [form, setForm] = useState<Partial<UpdateEmployeeRequest>>(blankForm())
  const [staffNo, setStaffNo] = useState<number>(0)

  const { data: existing } = useQuery({
    queryKey: ['employee', employeeId],
    queryFn: () => employeeApi.getById(employeeId!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (existing) {
      setStaffNo(existing.staffNo)
      setForm({
        id: existing.id,
        epfNo: existing.epfNo,
        isActive: existing.isActive,
        fullName: existing.fullName,
        nameWithInitials: existing.nameWithInitials,
        callingTitle: existing.callingTitle,
        callingName: existing.callingName,
        maidenName: existing.maidenName,
        otherName: existing.otherName,
        dateOfBirth: existing.dateOfBirth,
        gender: existing.gender,
        nicNo: existing.nicNo,
        nicIssuedDate: existing.nicIssuedDate,
        bloodGroup: existing.bloodGroup,
        nationalityId: existing.nationalityId,
        race: existing.race,
        religion: existing.religion,
        maritalStatus: existing.maritalStatus,
        marriedDate: existing.marriedDate,
        livingAddress: existing.livingAddress,
        permanentAddress: existing.permanentAddress,
        mobilePhone: existing.mobilePhone,
        homePhone: existing.homePhone,
        officePhone: existing.officePhone,
        officeExtNo: existing.officeExtNo,
        workEmail: existing.workEmail,
        personalEmail: existing.personalEmail,
        passportNo: existing.passportNo,
        passportIssuedDate: existing.passportIssuedDate,
        passportExpiryDate: existing.passportExpiryDate,
        drivingLicenseNo: existing.drivingLicenseNo,
        drivingLicenseIssuedDate: existing.drivingLicenseIssuedDate,
        drivingLicenseExpiryDate: existing.drivingLicenseExpiryDate,
        tinNo: existing.tinNo,
        tinIssuedDate: existing.tinIssuedDate,
        joinedDate: existing.joinedDate,
        gradeId: existing.gradeId,
        designationId: existing.designationId,
        basis: existing.basis,
        permanentDate: existing.permanentDate,
        contractExpDate: existing.contractExpDate,
        probationStatus: existing.probationStatus,
        probationExpDate: existing.probationExpDate,
        probationConfirmedDate: existing.probationConfirmedDate,
        orgUnitId: existing.orgUnitId,
        category: existing.category,
        staffCategory: existing.staffCategory,
        departmentId: existing.departmentId,
        subDepartmentId: existing.subDepartmentId,
        supervisorId: existing.supervisorId,
        costCenterId: existing.costCenterId,
        shiftType: existing.shiftType,
        shiftScheduleId: existing.shiftScheduleId,
        punchMode: existing.punchMode,
        isResigned: existing.isResigned,
        resignedDate: existing.resignedDate,
        status: existing.status,
        salaryGradeId: existing.salaryGradeId,
        salaryMethod: existing.salaryMethod,
        paymentMethod: existing.paymentMethod,
        payOT: existing.payOT,
        payEarlyOT: existing.payEarlyOT,
        holidayOT: existing.holidayOT,
        otMethod: existing.otMethod,
        customOTRate: existing.customOTRate,
        otRate1: existing.otRate1,
        otRate2: existing.otRate2,
        otRate3: existing.otRate3,
        deductLate: existing.deductLate,
        deductNoPay: existing.deductNoPay,
        flexiHours: existing.flexiHours,
        payAsDailyWage: existing.payAsDailyWage,
        dailyWage: existing.dailyWage,
        payGroupId: existing.payGroupId,
        basicSalary: existing.basicSalary,
        taxTableId: existing.taxTableId,
        memberStatusDescriptionId: existing.memberStatusDescriptionId,
        occupationalGradeDescriptionId: existing.occupationalGradeDescriptionId,
        epf: existing.epf,
        etf: existing.etf,
        payee: existing.payee,
        cardNo: existing.cardNo,
        allowWebAccess: existing.allowWebAccess,
        username: existing.username,
      })
    }
  }, [existing])

  // ── Lookup data for dropdowns ────────────────────────────────────────────────
  // ── Lookup data for dropdowns ────────────────────────────────────────────────
  const { data: orgUnits = [] } = useQuery<SimpleOption[]>({
    queryKey: ['orgunits'],
    queryFn: () => apiClient.get<{ id: number; name: string }[]>('/organization/org-units').then(r => r.data),
  })
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: departmentApi.getAll,
  })
  const { data: grades = [] } = useQuery({
    queryKey: ['grades'],
    queryFn: gradeApi.getAll,
  })
  const { data: designations = [] } = useQuery<SimpleOption[]>({
    queryKey: ['designations'],
    queryFn: () => apiClient.get<{ id: number; title: string }[]>('/employees/designations').then(r =>
      r.data.map(d => ({ id: d.id, name: d.title }))
    ),
  })
  const { data: supervisors = [] } = useQuery<SimpleOption[]>({
    queryKey: ['employees-simple'],
    queryFn: () => employeeApi.getAll().then(list => list.map(e => ({ id: e.id, name: e.fullName }))),
  })
  const { data: costCenters = [] } = useQuery<SimpleOption[]>({
    queryKey: ['costcenters'],
    queryFn: () => apiClient.get<{ id: number; name: string }[]>('/organization/cost-centers').then(r => r.data),
  })
  const { data: nationalities = [] } = useQuery({
    queryKey: ['nationalities'],
    queryFn: () => lookupApi.getList('nationalities'),
  })
  const { data: taxTables = [] } = useQuery({
    queryKey: ['tax-tables'],
    queryFn: () => lookupApi.getList('tax-tables'),
  })
  const { data: memberStatusDescriptions = [] } = useQuery({
    queryKey: ['member-status-descriptions'],
    queryFn: () => lookupApi.getList('member-status-descriptions'),
  })
  const { data: occupationalGradeDescriptions = [] } = useQuery({
    queryKey: ['occupational-grade-descriptions'],
    queryFn: () => occupationalGradeApi.getAll(),
  })
  const { data: religions = [] } = useQuery({
    queryKey: ['religions'],
    queryFn: () => lookupApi.getList('religions'),
  })
  const { data: races = [] } = useQuery({
    queryKey: ['races'],
    queryFn: () => lookupApi.getList('races'),
  })
  const { data: shiftSchedules = [] } = useQuery({
    queryKey: ['shifts'],
    queryFn: getShifts,
  })
  const { data: payGroups = [] } = useQuery({
    queryKey: ['pay-groups'],
    queryFn: getPayGroups,
  })
  const { data: salaryGrades = [] } = useQuery({
    queryKey: ['salary-grades'],
    queryFn: getSalaryGrades,
  })

  const set = <K extends keyof UpdateEmployeeRequest>(key: K, value: UpdateEmployeeRequest[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const createMut = useMutation({
    mutationFn: (data: CreateEmployeeRequest) => employeeApi.create(data),
    onSuccess: () => onSaved(),
  })

  const updateMut = useMutation({
    mutationFn: (data: UpdateEmployeeRequest) => employeeApi.update(data.id, data),
    onSuccess: () => onSaved(),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isEdit) {
      updateMut.mutate(form as UpdateEmployeeRequest)
    } else {
      createMut.mutate({
        staffNo,
        fullName: form.fullName!,
        nameWithInitials: form.nameWithInitials!,
        callingTitle: form.callingTitle!,
        callingName: form.callingName!,
        dateOfBirth: form.dateOfBirth!,
        gender: form.gender!,
        workEmail: form.workEmail!,
        joinedDate: form.joinedDate!,
        orgUnitId: form.orgUnitId!,
        basis: form.basis!,
      })
    }
  }

  const isSaving = createMut.isPending || updateMut.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 overflow-y-auto py-8">
      <div className="bg-page border border-line rounded-xl w-full max-w-4xl mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <h2 className="text-lg font-semibold text-heading">
            {isEdit ? 'Edit Employee' : 'New Employee'}
          </h2>
          <button onClick={onClose} className="icon-btn !w-8 !h-8">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-3 max-h-[75vh] overflow-y-auto">

            {/* 1. Basic Info */}
            <Section title="Basic Info" defaultOpen>
              <Row>
                <Field label="Staff No *">
                  <input type="number" className={inputCls} value={staffNo || ''} onChange={e => setStaffNo(Number(e.target.value))} disabled={isEdit} />
                </Field>
                <Field label="EPF No">
                  <Input value={form.epfNo} onChange={v => set('epfNo', v || null)} />
                </Field>
                <Field label="Active">
                  <div className="flex items-center h-8">
                    <Checkbox label="Active Employee" checked={form.isActive} onChange={v => set('isActive', v)} />
                  </div>
                </Field>
              </Row>
            </Section>

            {/* 2. Name */}
            <Section title="Name" defaultOpen>
              <Row>
                <Field label="Calling Title *">
                  <Select value={form.callingTitle} onChange={v => set('callingTitle', v)} options={CALLING_TITLES} />
                </Field>
                <Field label="Full Name *">
                  <Input value={form.fullName} onChange={v => set('fullName', v)} />
                </Field>
                <Field label="Name With Initials *">
                  <Input value={form.nameWithInitials} onChange={v => set('nameWithInitials', v)} />
                </Field>
                <Field label="Calling Name *">
                  <Input value={form.callingName} onChange={v => set('callingName', v)} />
                </Field>
                <Field label="Maiden Name">
                  <Input value={form.maidenName} onChange={v => set('maidenName', v || null)} />
                </Field>
                <Field label="Other Name">
                  <Input value={form.otherName} onChange={v => set('otherName', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 3. Personal */}
            <Section title="Personal Information">
              <Row>
                <Field label="Date of Birth *">
                  <Input type="date" value={form.dateOfBirth} onChange={v => set('dateOfBirth', v)} />
                </Field>
                <Field label="Gender *">
                  <Select value={form.gender} onChange={v => set('gender', v)} options={GENDERS} />
                </Field>
                <Field label="Marital Status *">
                  <Select value={form.maritalStatus} onChange={v => set('maritalStatus', v)} options={MARITAL_STATUSES} />
                </Field>
                <Field label="Married Date">
                  <Input type="date" value={form.marriedDate} onChange={v => set('marriedDate', v || null)} />
                </Field>
                <Field label="Blood Group">
                  <Select value={form.bloodGroup} onChange={v => set('bloodGroup', v || null)} options={BLOOD_GROUPS} />
                </Field>
                <Field label="Nationality">
                  <LookupSelect value={form.nationalityId} onChange={v => set('nationalityId', v)} options={nationalities} />
                </Field>
                <Field label="Race">
                  <select className={selectCls} value={form.race ?? ''} onChange={e => set('race', e.target.value || null)}>
                    <option value="">— Select —</option>
                    {races.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                  </select>
                </Field>
                <Field label="Religion">
                  <select className={selectCls} value={form.religion ?? ''} onChange={e => set('religion', e.target.value || null)}>
                    <option value="">— Select —</option>
                    {religions.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                  </select>
                </Field>
              </Row>
            </Section>

            {/* 4. NIC */}
            <Section title="NIC">
              <Row>
                <Field label="NIC No">
                  <Input value={form.nicNo} onChange={v => set('nicNo', v || null)} />
                </Field>
                <Field label="NIC Issued Date">
                  <Input type="date" value={form.nicIssuedDate} onChange={v => set('nicIssuedDate', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 5. Address */}
            <Section title="Address">
              <Field label="Living Address">
                <textarea className={inputCls} rows={2} value={form.livingAddress ?? ''} onChange={e => set('livingAddress', e.target.value || null)} />
              </Field>
              <Field label="Permanent Address">
                <textarea className={inputCls} rows={2} value={form.permanentAddress ?? ''} onChange={e => set('permanentAddress', e.target.value || null)} />
              </Field>
            </Section>

            {/* 6. Contact */}
            <Section title="Contact">
              <Row>
                <Field label="Work Email *">
                  <Input type="email" value={form.workEmail} onChange={v => set('workEmail', v)} />
                </Field>
                <Field label="Personal Email">
                  <Input type="email" value={form.personalEmail} onChange={v => set('personalEmail', v || null)} />
                </Field>
                <Field label="Mobile Phone">
                  <Input value={form.mobilePhone} onChange={v => set('mobilePhone', v || null)} />
                </Field>
                <Field label="Home Phone">
                  <Input value={form.homePhone} onChange={v => set('homePhone', v || null)} />
                </Field>
                <Field label="Office Phone">
                  <Input value={form.officePhone} onChange={v => set('officePhone', v || null)} />
                </Field>
                <Field label="Office Ext No">
                  <Input value={form.officeExtNo} onChange={v => set('officeExtNo', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 7. Passport */}
            <Section title="Passport">
              <Row>
                <Field label="Passport No">
                  <Input value={form.passportNo} onChange={v => set('passportNo', v || null)} />
                </Field>
                <Field label="Issued Date">
                  <Input type="date" value={form.passportIssuedDate} onChange={v => set('passportIssuedDate', v || null)} />
                </Field>
                <Field label="Expiry Date">
                  <Input type="date" value={form.passportExpiryDate} onChange={v => set('passportExpiryDate', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 8. Driving License */}
            <Section title="Driving License">
              <Row>
                <Field label="License No">
                  <Input value={form.drivingLicenseNo} onChange={v => set('drivingLicenseNo', v || null)} />
                </Field>
                <Field label="Issued Date">
                  <Input type="date" value={form.drivingLicenseIssuedDate} onChange={v => set('drivingLicenseIssuedDate', v || null)} />
                </Field>
                <Field label="Expiry Date">
                  <Input type="date" value={form.drivingLicenseExpiryDate} onChange={v => set('drivingLicenseExpiryDate', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 9. TIN */}
            <Section title="TIN">
              <Row>
                <Field label="TIN No">
                  <Input value={form.tinNo} onChange={v => set('tinNo', v || null)} />
                </Field>
                <Field label="Issued Date">
                  <Input type="date" value={form.tinIssuedDate} onChange={v => set('tinIssuedDate', v || null)} />
                </Field>
              </Row>
            </Section>

            {/* 10. Employment */}
            <Section title="Employment" defaultOpen>
              <Row>
                <Field label="Joined Date *">
                  <Input type="date" value={form.joinedDate} onChange={v => set('joinedDate', v)} />
                </Field>
                <Field label="Employment Basis *">
                  <Select value={form.basis} onChange={v => set('basis', v)} options={EMP_BASES} />
                </Field>
                <Field label="Probation Status">
                  <Select value={form.probationStatus} onChange={v => set('probationStatus', v)} options={PROBATION_STATI} />
                </Field>
                <Field label="Probation Exp Date">
                  <Input type="date" value={form.probationExpDate} onChange={v => set('probationExpDate', v || null)} />
                </Field>
                <Field label="Probation Confirmed Date">
                  <Input type="date" value={form.probationConfirmedDate} onChange={v => set('probationConfirmedDate', v || null)} />
                </Field>
                <Field label="Permanent Date">
                  <Input type="date" value={form.permanentDate} onChange={v => set('permanentDate', v || null)} />
                </Field>
                <Field label="Contract Exp Date">
                  <Input type="date" value={form.contractExpDate} onChange={v => set('contractExpDate', v || null)} />
                </Field>
                <Field label="Status">
                  <Select value={form.status} onChange={v => set('status', v)} options={EMP_STATUSES} />
                </Field>
              </Row>
              <Row>
                <Field label="Grade">
                  <LookupSelect value={form.gradeId} onChange={v => set('gradeId', v)} options={grades.map(g => ({ id: g.id, name: g.name }))} />
                </Field>
                <Field label="Designation">
                  <LookupSelect value={form.designationId} onChange={v => set('designationId', v)} options={designations} />
                </Field>
              </Row>
            </Section>

            {/* 11. Org Unit */}
            <Section title="Organisation" defaultOpen>
              <Row>
                <Field label="Org Unit *">
                  <LookupSelect value={form.orgUnitId ?? null} onChange={v => set('orgUnitId', v ?? 0)} options={orgUnits} placeholder="Select Org Unit" />
                </Field>
                <Field label="Department">
                  <LookupSelect value={form.departmentId} onChange={v => set('departmentId', v)} options={departments.map(d => ({ id: d.id, name: d.name }))} />
                </Field>
                <Field label="Sub Department">
                  <LookupSelect value={form.subDepartmentId} onChange={v => set('subDepartmentId', v)} options={departments.map(d => ({ id: d.id, name: d.name }))} />
                </Field>
                <Field label="Supervisor">
                  <LookupSelect value={form.supervisorId} onChange={v => set('supervisorId', v)} options={supervisors} />
                </Field>
                <Field label="Cost Center">
                  <LookupSelect value={form.costCenterId} onChange={v => set('costCenterId', v)} options={costCenters} />
                </Field>
                <Field label="Category">
                  <Input value={form.category} onChange={v => set('category', v || null)} />
                </Field>
                <Field label="Staff Category">
                  <Select value={form.staffCategory} onChange={v => set('staffCategory', v)} options={STAFF_CATEGORIES} />
                </Field>
              </Row>
            </Section>

            {/* 12. Shift */}
            <Section title="Shift">
              <Row>
                <Field label="Shift Type">
                  <Select value={form.shiftType} onChange={v => set('shiftType', v)} options={SHIFT_TYPES} />
                </Field>
                <Field label="Punch Mode">
                  <Select value={form.punchMode} onChange={v => set('punchMode', v)} options={PUNCH_MODES} />
                </Field>
                <Field label="Shift Schedule">
                  <LookupSelect value={form.shiftScheduleId} onChange={v => set('shiftScheduleId', v)} options={shiftSchedules.map(s => ({ id: s.id, name: s.name }))} />
                </Field>
              </Row>
            </Section>

            {/* 13. Remuneration */}
            <Section title="Remuneration">
              <Row>
                <Field label="Labour Act (from company)">
                  <input className={inputCls} readOnly disabled
                    value={isEdit ? (form.salaryMethod === 'WagesBoard' ? 'Wages Board Ordinance' : 'Shop and Office Employees Act') : 'Set by the selected company'} />
                </Field>
                <Field label="Payment Method">
                  <Select value={form.paymentMethod} onChange={v => set('paymentMethod', v)} options={PAYMENT_METHODS} />
                </Field>
                <Field label="Basic Salary">
                  <Input type="number" value={form.basicSalary} onChange={v => set('basicSalary', Number(v))} />
                </Field>
                <Field label="Daily Wage">
                  <Input type="number" value={form.dailyWage} onChange={v => set('dailyWage', v ? Number(v) : null)} />
                </Field>
                <Field label="Pay Group">
                  <LookupSelect value={form.payGroupId} onChange={v => set('payGroupId', v)} options={payGroups.map(g => ({ id: g.id, name: g.name }))} />
                </Field>
                <Field label="Salary Grade">
                  <LookupSelect value={form.salaryGradeId} onChange={v => set('salaryGradeId', v)} options={salaryGrades} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-4 pt-1">
                <Checkbox label="Pay OT" checked={form.payOT} onChange={v => set('payOT', v)} />
                <Checkbox label="Pay Early OT" checked={form.payEarlyOT} onChange={v => set('payEarlyOT', v)} />
                <Checkbox label="Holiday OT" checked={form.holidayOT} onChange={v => set('holidayOT', v)} />
                <Checkbox label="Deduct Late" checked={form.deductLate} onChange={v => set('deductLate', v)} />
                <Checkbox label="Deduct No Pay" checked={form.deductNoPay} onChange={v => set('deductNoPay', v)} />
                <Checkbox label="Flexi Hours" checked={form.flexiHours} onChange={v => set('flexiHours', v)} />
                <Checkbox label="Pay As Daily Wage" checked={form.payAsDailyWage} onChange={v => set('payAsDailyWage', v)} />
              </div>
            </Section>

            {/* 14. OT Rates */}
            <Section title="OT Rates">
              <Row>
                <Field label="OT Method">
                  <Select value={form.otMethod} onChange={v => set('otMethod', v)} options={OT_METHODS} />
                </Field>
                <Field label="Custom OT Rate">
                  <div className="flex items-center h-8">
                    <Checkbox label="Enable Custom Rate" checked={form.customOTRate} onChange={v => set('customOTRate', v)} />
                  </div>
                </Field>
              </Row>
              <Row>
                <Field label="OT Rate 1">
                  <Input type="number" value={form.otRate1} onChange={v => set('otRate1', v ? Number(v) : null)} />
                </Field>
                <Field label="OT Rate 2">
                  <Input type="number" value={form.otRate2} onChange={v => set('otRate2', v ? Number(v) : null)} />
                </Field>
                <Field label="OT Rate 3">
                  <Input type="number" value={form.otRate3} onChange={v => set('otRate3', v ? Number(v) : null)} />
                </Field>
              </Row>
            </Section>

            {/* 15. Regulatory Compliance */}
            <Section title="Regulatory Compliance">
              <Row>
                <Field label="Tax Table">
                  <LookupSelect value={form.taxTableId} onChange={v => set('taxTableId', v)} options={taxTables.map(t => ({ id: t.id, name: t.name }))} />
                </Field>
                <Field label="Member Status Description">
                  <LookupSelect value={form.memberStatusDescriptionId} onChange={v => set('memberStatusDescriptionId', v)} options={memberStatusDescriptions.map(m => ({ id: m.id, name: m.name }))} />
                </Field>
                <Field label="Occupational Grade Description">
                  <LookupSelect value={form.occupationalGradeDescriptionId} onChange={v => set('occupationalGradeDescriptionId', v)} options={occupationalGradeDescriptions.map(o => ({ id: o.id, name: o.name }))} />
                </Field>
              </Row>
              <div className="flex flex-wrap gap-4 pt-1">
                <Checkbox label="EPF" checked={form.epf} onChange={v => set('epf', v)} />
                <Checkbox label="ETF" checked={form.etf} onChange={v => set('etf', v)} />
                <Checkbox label="Payee" checked={form.payee} onChange={v => set('payee', v)} />
              </div>
            </Section>

            {/* 16. Access Control */}
            <Section title="Access Control">
              <Row>
                <Field label="Card No">
                  <Input value={form.cardNo} onChange={v => set('cardNo', v || null)} />
                </Field>
                <Field label="Username">
                  <Input value={form.username} onChange={v => set('username', v || null)} />
                </Field>
                <Field label="Web Access">
                  <div className="flex items-center h-8">
                    <Checkbox label="Allow Web Access" checked={form.allowWebAccess} onChange={v => set('allowWebAccess', v)} />
                  </div>
                </Field>
              </Row>
            </Section>

            {/* 16. Resignation */}
            {isEdit && (
              <Section title="Resignation">
                <Row>
                  <Field label="Is Resigned">
                    <div className="flex items-center h-8">
                      <Checkbox label="Resigned" checked={form.isResigned} onChange={v => set('isResigned', v)} />
                    </div>
                  </Field>
                  <Field label="Resigned Date">
                    <Input type="date" value={form.resignedDate} onChange={v => set('resignedDate', v || null)} />
                  </Field>
                </Row>
              </Section>
            )}

            {/* Sub-table sections — edit mode only */}
            {isEdit && employeeId !== null && (
              <>
                <DependentsSection employeeId={employeeId} qc={qc} />
                <EmergencyContactsSection employeeId={employeeId} qc={qc} />
                <BankAccountsSection employeeId={employeeId} qc={qc} />
                <QualificationsSection employeeId={employeeId} qc={qc} />
                <ExperiencesSection employeeId={employeeId} qc={qc} />
                <ExpertiseSection employeeId={employeeId} qc={qc} />
                <MembershipsSection employeeId={employeeId} qc={qc} />
                <AssetsSection employeeId={employeeId} qc={qc} />
                <MiscSection employeeId={employeeId} qc={qc} />
                <AttachmentsSection employeeId={employeeId} qc={qc} />
              </>
            )}

          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="btn btn-primary"
            >
              {isSaving ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Sub-section components ────────────────────────────────────────────────────

type QC = ReturnType<typeof useQueryClient>

// Dependents

function DependentsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<DependentDto, 'id'> => ({ name: '', relationship: '', dateOfBirth: null, telephone: null })
  const [editing, setEditing] = useState<DependentDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['dependents', employeeId], queryFn: () => employeeApi.getDependents(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['dependents', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM   = useMutation({ mutationFn: () => employeeApi.addDependent(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateDependent(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteDependent(employeeId, id), onSuccess: inv })

  const startEdit = (r: DependentDto) => { setEditing(r); setForm({ name: r.name, relationship: r.relationship, dateOfBirth: r.dateOfBirth, telephone: r.telephone }); setAdding(false) }

  return (
    <Section title="Dependents">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Name" value={r.name} />
            <SubCell label="Relationship" value={r.relationship} />
            <SubCell label="DOB" value={r.dateOfBirth} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <input className={inputCls} placeholder="Relationship" value={form.relationship} onChange={e => setForm(f => ({ ...f, relationship: e.target.value }))} />
            <input className={inputCls} type="date" value={form.dateOfBirth ?? ''} onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value || null }))} />
            <input className={inputCls} placeholder="Telephone" value={form.telephone ?? ''} onChange={e => setForm(f => ({ ...f, telephone: e.target.value || null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Emergency Contacts

function EmergencyContactsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<EmergencyContactDto, 'id'> => ({ name: '', relationship: '', mobileNo: null, homeTelNo: null, priorityOrder: 1 })
  const [editing, setEditing] = useState<EmergencyContactDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['emergency-contacts', employeeId], queryFn: () => employeeApi.getEmergencyContacts(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['emergency-contacts', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addEmergencyContact(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateEmergencyContact(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteEmergencyContact(employeeId, id), onSuccess: inv })

  const startEdit = (r: EmergencyContactDto) => { setEditing(r); setForm({ name: r.name, relationship: r.relationship, mobileNo: r.mobileNo, homeTelNo: r.homeTelNo, priorityOrder: r.priorityOrder }); setAdding(false) }

  return (
    <Section title="Emergency Contacts">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Name" value={r.name} />
            <SubCell label="Relationship" value={r.relationship} />
            <SubCell label="Mobile" value={r.mobileNo} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <input className={inputCls} placeholder="Relationship" value={form.relationship} onChange={e => setForm(f => ({ ...f, relationship: e.target.value }))} />
            <input className={inputCls} placeholder="Mobile No" value={form.mobileNo ?? ''} onChange={e => setForm(f => ({ ...f, mobileNo: e.target.value || null }))} />
            <input className={inputCls} placeholder="Home Tel" value={form.homeTelNo ?? ''} onChange={e => setForm(f => ({ ...f, homeTelNo: e.target.value || null }))} />
            <input className={inputCls} type="number" placeholder="Priority" value={form.priorityOrder} onChange={e => setForm(f => ({ ...f, priorityOrder: Number(e.target.value) }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Bank Accounts

function BankAccountsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<BankAccountDto, 'id'> => ({ bank: '', branch: '', accountNo: '', accountType: '', isActive: true })
  const [editing, setEditing] = useState<BankAccountDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['bank-accounts', employeeId], queryFn: () => employeeApi.getBankAccounts(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['bank-accounts', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addBankAccount(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateBankAccount(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteBankAccount(employeeId, id), onSuccess: inv })

  const startEdit = (r: BankAccountDto) => { setEditing(r); setForm({ bank: r.bank, branch: r.branch, accountNo: r.accountNo, accountType: r.accountType, isActive: r.isActive }); setAdding(false) }

  return (
    <Section title="Bank Accounts">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Bank" value={r.bank} />
            <SubCell label="Account No" value={r.accountNo} />
            <SubCell label="Type" value={r.accountType} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Bank" value={form.bank} onChange={e => setForm(f => ({ ...f, bank: e.target.value }))} />
            <input className={inputCls} placeholder="Branch" value={form.branch} onChange={e => setForm(f => ({ ...f, branch: e.target.value }))} />
            <input className={inputCls} placeholder="Account No" value={form.accountNo} onChange={e => setForm(f => ({ ...f, accountNo: e.target.value }))} />
            <input className={inputCls} placeholder="Account Type" value={form.accountType} onChange={e => setForm(f => ({ ...f, accountType: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm text-body col-span-full">
              <input type="checkbox" className={checkboxCls} checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} /> Active
            </label>
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Qualifications

function QualificationsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<QualificationDto, 'id'> => ({ type: '', qualification: '', year: null })
  const [editing, setEditing] = useState<QualificationDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['qualifications', employeeId], queryFn: () => employeeApi.getQualifications(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['qualifications', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addQualification(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateQualification(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteQualification(employeeId, id), onSuccess: inv })

  const startEdit = (r: QualificationDto) => { setEditing(r); setForm({ type: r.type, qualification: r.qualification, year: r.year }); setAdding(false) }

  return (
    <Section title="Qualifications">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Type" value={r.type} />
            <SubCell label="Qualification" value={r.qualification} />
            <SubCell label="Year" value={r.year} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Type" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} />
            <input className={inputCls} placeholder="Qualification" value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} />
            <input className={inputCls} type="number" placeholder="Year" value={form.year ?? ''} onChange={e => setForm(f => ({ ...f, year: e.target.value ? Number(e.target.value) : null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Experiences

function ExperiencesSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<ExperienceDto, 'id'> => ({ type: '', company: '', designation: '', startDate: null, endDate: null })
  const [editing, setEditing] = useState<ExperienceDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['experiences', employeeId], queryFn: () => employeeApi.getExperiences(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['experiences', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addExperience(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateExperience(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteExperience(employeeId, id), onSuccess: inv })

  const startEdit = (r: ExperienceDto) => { setEditing(r); setForm({ type: r.type, company: r.company, designation: r.designation, startDate: r.startDate, endDate: r.endDate }); setAdding(false) }

  return (
    <Section title="Experience">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Company" value={r.company} />
            <SubCell label="Designation" value={r.designation} />
            <SubCell label="Period" value={`${r.startDate ?? '?'} – ${r.endDate ?? 'Present'}`} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Type" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} />
            <input className={inputCls} placeholder="Company" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
            <input className={inputCls} placeholder="Designation" value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} />
            <input className={inputCls} type="date" value={form.startDate ?? ''} onChange={e => setForm(f => ({ ...f, startDate: e.target.value || null }))} />
            <input className={inputCls} type="date" value={form.endDate ?? ''} onChange={e => setForm(f => ({ ...f, endDate: e.target.value || null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Expertise

function ExpertiseSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<ExpertiseDto, 'id'> => ({ domain: '', area: '', description: null })
  const [editing, setEditing] = useState<ExpertiseDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['expertise', employeeId], queryFn: () => employeeApi.getExpertise(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['expertise', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addExpertise(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateExpertise(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteExpertise(employeeId, id), onSuccess: inv })

  const startEdit = (r: ExpertiseDto) => { setEditing(r); setForm({ domain: r.domain, area: r.area, description: r.description }); setAdding(false) }

  return (
    <Section title="Expertise">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Domain" value={r.domain} />
            <SubCell label="Area" value={r.area} />
            <SubCell label="Description" value={r.description} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Domain" value={form.domain} onChange={e => setForm(f => ({ ...f, domain: e.target.value }))} />
            <input className={inputCls} placeholder="Area" value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} />
            <input className={inputCls} placeholder="Description" value={form.description ?? ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Memberships

function MembershipsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<MembershipDto, 'id'> => ({ type: '', institute: '', title: '' })
  const [editing, setEditing] = useState<MembershipDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['memberships', employeeId], queryFn: () => employeeApi.getMemberships(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['memberships', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addMembership(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateMembership(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteMembership(employeeId, id), onSuccess: inv })

  const startEdit = (r: MembershipDto) => { setEditing(r); setForm({ type: r.type, institute: r.institute, title: r.title }); setAdding(false) }

  return (
    <Section title="Memberships">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Type" value={r.type} />
            <SubCell label="Institute" value={r.institute} />
            <SubCell label="Title" value={r.title} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Type" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} />
            <input className={inputCls} placeholder="Institute" value={form.institute} onChange={e => setForm(f => ({ ...f, institute: e.target.value }))} />
            <input className={inputCls} placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Assets

function AssetsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<AssetDto, 'id'> => ({ type: '', status: '', issuedDate: null, returnedDate: null })
  const [editing, setEditing] = useState<AssetDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['assets', employeeId], queryFn: () => employeeApi.getAssets(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['assets', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addAsset(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateAsset(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteAsset(employeeId, id), onSuccess: inv })

  const startEdit = (r: AssetDto) => { setEditing(r); setForm({ type: r.type, status: r.status, issuedDate: r.issuedDate, returnedDate: r.returnedDate }); setAdding(false) }

  return (
    <Section title="Assets">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Type" value={r.type} />
            <SubCell label="Status" value={r.status} />
            <SubCell label="Issued" value={r.issuedDate} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Type" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} />
            <input className={inputCls} placeholder="Status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} />
            <input className={inputCls} type="date" value={form.issuedDate ?? ''} onChange={e => setForm(f => ({ ...f, issuedDate: e.target.value || null }))} />
            <input className={inputCls} type="date" value={form.returnedDate ?? ''} onChange={e => setForm(f => ({ ...f, returnedDate: e.target.value || null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}

// Attachments

// Files are served by the API under /uploads (signed-in only; proxied by Vite in development).

function AttachmentsSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName]   = useState('')
  const [editDesc, setEditDesc]   = useState('')
  const [desc, setDesc]           = useState('')
  const [fileInput, setFileInput] = useState<HTMLInputElement | null>(null)

  const { data = [] } = useQuery({ queryKey: ['attachments', employeeId], queryFn: () => employeeApi.getAttachments(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['attachments', employeeId] }); setEditingId(null); setEditName(''); setEditDesc(''); setDesc('') }

  const uploadM = useMutation({
    mutationFn: (file: File) => employeeApi.uploadAttachment(employeeId, file, desc || undefined),
    onSuccess: inv,
  })
  const updateM = useMutation({
    mutationFn: () => employeeApi.updateAttachment(employeeId, editingId!, editName, editDesc || null),
    onSuccess: inv,
  })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteAttachment(employeeId, id), onSuccess: inv })

  const startEdit = (r: AttachmentDto) => { setEditingId(r.id); setEditName(r.name); setEditDesc(r.description ?? '') }

  return (
    <Section title="Attachments">
      <div className="space-y-2">
        {data.map(r => (
          editingId === r.id ? (
            <div key={r.id} className="grid grid-cols-2 gap-2 p-3 bg-subtle rounded border border-line-strong">
              <input className={inputCls} placeholder="Name" value={editName} onChange={e => setEditName(e.target.value)} />
              <input className={inputCls} placeholder="Description" value={editDesc} onChange={e => setEditDesc(e.target.value)} />
              <div className="col-span-full flex gap-2">
                <button type="button" className={addBtnCls} onClick={() => updateM.mutate()}>Save</button>
                <button type="button" className={editBtnCls} onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
              <SubCell label="Name" value={r.name} />
              <SubCell label="Description" value={r.description} />
              <SubCell label="File" value={
                <button type="button" onClick={() => employeeApi.downloadAttachment(r.filePath, r.filePath.split('/').pop() ?? r.name)}
                  className="text-primary underline text-xs truncate block">
                  Download
                </button>
              } />
            </SubTableRow>
          )
        ))}

        {/* Upload row */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            ref={el => setFileInput(el)}
            type="file"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) { uploadM.mutate(f); e.target.value = '' }
            }}
          />
          <input className={`${inputCls} max-w-xs`} placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
          <button
            type="button"
            className={addBtnCls}
            disabled={uploadM.isPending}
            onClick={() => fileInput?.click()}
          >
            <Plus size={12} /> {uploadM.isPending ? 'Uploading…' : 'Upload File'}
          </button>
        </div>
      </div>
    </Section>
  )
}

// Misc Activities

function MiscSection({ employeeId, qc }: { employeeId: number; qc: QC }) {
  const blank = (): Omit<MiscDto, 'id'> => ({ activity: '', remarks: null })
  const [editing, setEditing] = useState<MiscDto | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank())

  const { data = [] } = useQuery({ queryKey: ['misc-activities', employeeId], queryFn: () => employeeApi.getMiscActivities(employeeId) })
  const inv = () => { qc.invalidateQueries({ queryKey: ['misc-activities', employeeId] }); setAdding(false); setEditing(null); setForm(blank()) }

  const addM    = useMutation({ mutationFn: () => employeeApi.addMisc(employeeId, form), onSuccess: inv })
  const updateM = useMutation({ mutationFn: () => employeeApi.updateMisc(employeeId, editing!.id, { ...editing!, ...form }), onSuccess: inv })
  const deleteM = useMutation({ mutationFn: (id: number) => employeeApi.deleteMisc(employeeId, id), onSuccess: inv })

  const startEdit = (r: MiscDto) => { setEditing(r); setForm({ activity: r.activity, remarks: r.remarks }); setAdding(false) }

  return (
    <Section title="Misc Activities">
      <div className="space-y-2">
        {data.map(r => (
          <SubTableRow key={r.id} onEdit={() => startEdit(r)} onDelete={() => deleteM.mutate(r.id)}>
            <SubCell label="Activity" value={r.activity} />
            <SubCell label="Remarks" value={r.remarks} />
          </SubTableRow>
        ))}
        {(adding || editing) && (
          <div className="grid grid-cols-2 gap-2 p-3 bg-subtle rounded border border-line-strong">
            <input className={inputCls} placeholder="Activity" value={form.activity} onChange={e => setForm(f => ({ ...f, activity: e.target.value }))} />
            <input className={inputCls} placeholder="Remarks" value={form.remarks ?? ''} onChange={e => setForm(f => ({ ...f, remarks: e.target.value || null }))} />
            <div className="col-span-full flex gap-2">
              <button type="button" className={addBtnCls} onClick={() => editing ? updateM.mutate() : addM.mutate()}>Save</button>
              <button type="button" className={editBtnCls} onClick={() => { setAdding(false); setEditing(null); setForm(blank()) }}>Cancel</button>
            </div>
          </div>
        )}
        {!adding && !editing && (
          <button type="button" className={addBtnCls} onClick={() => { setAdding(true); setForm(blank()) }}><Plus size={12} /> Add</button>
        )}
      </div>
    </Section>
  )
}
