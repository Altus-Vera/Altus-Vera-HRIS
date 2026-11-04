import { useState } from 'react'
import { Building2, GitBranch, DollarSign, Globe, MapPin, Layers } from 'lucide-react'
import OrgUnitsTab from './tabs/OrgUnitsTab'
import OrgChartTab from './tabs/OrgChartTab'
import CostCentersTab from './tabs/CostCentersTab'
import CountriesTab from './tabs/CountriesTab'
import LocationsTab from './tabs/LocationsTab'
import LevelsTab from './tabs/LevelsTab'

const TABS = [
  { id: 'org-units',    label: 'Org Units',    icon: Building2  },
  { id: 'org-chart',    label: 'Org Chart',    icon: GitBranch  },
  { id: 'cost-centers', label: 'Cost Centers', icon: DollarSign },
  { id: 'countries',    label: 'Countries',    icon: Globe      },
  { id: 'locations',    label: 'Locations',    icon: MapPin     },
  { id: 'levels',       label: 'Levels',       icon: Layers     },
] as const

type TabId = typeof TABS[number]['id']

export default function OrganizationPage() {
  const [active, setActive] = useState<TabId>('org-units')

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="px-6 pt-6 pb-0">
        <h1 className="text-xl font-semibold text-white mb-4">Organization</h1>

        {/* Tab bar */}
        <div className="flex gap-1 border-b border-slate-700">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                active === id
                  ? 'border-brand-600 text-brand-500'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto p-6">
        {active === 'org-units'    && <OrgUnitsTab />}
        {active === 'org-chart'    && <OrgChartTab />}
        {active === 'cost-centers' && <CostCentersTab />}
        {active === 'countries'    && <CountriesTab />}
        {active === 'locations'    && <LocationsTab />}
        {active === 'levels'       && <LevelsTab />}
      </div>
    </div>
  )
}
