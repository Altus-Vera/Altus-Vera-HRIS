import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { X, ChevronDown, ChevronRight } from 'lucide-react'
import { employeeApi, CreateEmployeeRequest, UpdateEmployeeRequest } from '../api/employeeApi'

// ── Constants ────────────────────────────────────────────────────────────────

const CALLING_TITLES    = ['Mr', 'Mrs', 'Miss', 'Dr', 'Rev', 'Prof']
const GENDERS           = ['Male', 'Female']
const MARITAL_STATUSES  = ['Single', 'Married', 'Divorced', 'Widowed', 'Separated']
const BLOOD_GROUPS      = ['OPositive', 'BPositive', 'APositive', 'ABPositive', 'ONegative', 'BNegative', 'ANegative', 'ABNegative']
const EMP_BASES         = ['Permanent', 'Contract', 'Casual']
const PROBATION_STATI   = ['Probation', 'Confirmed']
const STAFF_CATEGORIES  = ['OfficeStaff', 'Labourer', 'TemporaryLabourer', 'Rep']
const SHIFT_TYPES       = ['Shift', 'Roster']
const PUNCH_MODES       = ['LastOut', 'SpecificOut']
const SALARY_METHODS    = ['ShopAndOffice', 'WagesBoard']
const PAYMENT_METHODS   = ['BankTransfer', 'Cash', 'Cheque']
const OT_METHODS        = ['Auto', 'Custom']
const EMP_STATUSES      = ['Probation', 'Confirmed', 'Resigned', 'Terminated', 'Retired']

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
    allowWebAccess: false,
  }
}

// ── Section accordion ─────────────────────────────────────────────────────────

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-navy-700 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-navy-800 text-sm font-medium text-slate-200 hover:bg-navy-750 transition-colors"
      >
        {title}
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && <div className="p-4 bg-navy-900 space-y-3">{children}</div>}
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
      <label className="text-xs text-slate-400">{label}</label>
      {children}
    </div>
  )
}

const inputCls = "rounded bg-navy-800 border border-navy-700 px-2.5 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-600 w-full"
const selectCls = inputCls
const checkboxCls = "w-4 h-4 accent-blue-600"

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
    <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
      <input type="checkbox" className={checkboxCls} checked={!!checked} onChange={e => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function EmployeeFormModal({ employeeId, onClose, onSaved }: Props) {
  const isEdit = employeeId !== null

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
        cardNo: existing.cardNo,
        allowWebAccess: existing.allowWebAccess,
        username: existing.username,
      })
    }
  }, [existing])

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
      <div className="bg-navy-950 border border-navy-700 rounded-xl w-full max-w-4xl mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-700">
          <h2 className="text-lg font-semibold text-white">
            {isEdit ? 'Edit Employee' : 'New Employee'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-navy-700 text-slate-400 hover:text-white transition-colors">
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
                  <input type="number" className={inputCls} value={form.nationalityId ?? ''} onChange={e => set('nationalityId', e.target.value ? Number(e.target.value) : null)} placeholder="Nationality ID" />
                </Field>
                <Field label="Race">
                  <Input value={form.race} onChange={v => set('race', v || null)} />
                </Field>
                <Field label="Religion">
                  <Input value={form.religion} onChange={v => set('religion', v || null)} />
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
                  <input type="number" className={inputCls} value={form.gradeId ?? ''} onChange={e => set('gradeId', e.target.value ? Number(e.target.value) : null)} placeholder="Grade ID" />
                </Field>
                <Field label="Designation">
                  <input type="number" className={inputCls} value={form.designationId ?? ''} onChange={e => set('designationId', e.target.value ? Number(e.target.value) : null)} placeholder="Designation ID" />
                </Field>
              </Row>
            </Section>

            {/* 11. Org Unit */}
            <Section title="Organisation" defaultOpen>
              <Row>
                <Field label="Org Unit *">
                  <input type="number" className={inputCls} value={form.orgUnitId || ''} onChange={e => set('orgUnitId', Number(e.target.value))} />
                </Field>
                <Field label="Department">
                  <input type="number" className={inputCls} value={form.departmentId ?? ''} onChange={e => set('departmentId', e.target.value ? Number(e.target.value) : null)} />
                </Field>
                <Field label="Sub Department">
                  <input type="number" className={inputCls} value={form.subDepartmentId ?? ''} onChange={e => set('subDepartmentId', e.target.value ? Number(e.target.value) : null)} />
                </Field>
                <Field label="Supervisor">
                  <input type="number" className={inputCls} value={form.supervisorId ?? ''} onChange={e => set('supervisorId', e.target.value ? Number(e.target.value) : null)} />
                </Field>
                <Field label="Cost Center">
                  <input type="number" className={inputCls} value={form.costCenterId ?? ''} onChange={e => set('costCenterId', e.target.value ? Number(e.target.value) : null)} />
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
                  <input type="number" className={inputCls} value={form.shiftScheduleId ?? ''} onChange={e => set('shiftScheduleId', e.target.value ? Number(e.target.value) : null)} />
                </Field>
              </Row>
            </Section>

            {/* 13. Remuneration */}
            <Section title="Remuneration">
              <Row>
                <Field label="Salary Method">
                  <Select value={form.salaryMethod} onChange={v => set('salaryMethod', v)} options={SALARY_METHODS} />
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
                  <input type="number" className={inputCls} value={form.payGroupId ?? ''} onChange={e => set('payGroupId', e.target.value ? Number(e.target.value) : null)} />
                </Field>
                <Field label="Salary Grade">
                  <input type="number" className={inputCls} value={form.salaryGradeId ?? ''} onChange={e => set('salaryGradeId', e.target.value ? Number(e.target.value) : null)} />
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

            {/* 15. Access Control */}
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

          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-navy-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-navy-800 border border-navy-700 text-sm text-slate-300 hover:text-white hover:bg-navy-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm text-white font-medium transition-colors disabled:opacity-50"
            >
              {isSaving ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
