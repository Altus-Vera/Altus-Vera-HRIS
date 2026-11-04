import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/DataTable';
import { getAssessmentSheets } from '../api/performanceApi';

export function AssessmentSheetsPage() {
  const { data: items = [] } = useQuery({ queryKey: ['assessment-sheets'], queryFn: getAssessmentSheets });

  const columns = [
    { key: 'performanceEvaluationName' as const, label: 'Performance Evaluation' },
    { key: 'stageName' as const, label: 'Performance Evaluation Stage' },
    { key: 'employeeName' as const, label: 'Employee' },
  ];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Assessment Sheet</h1>
      </div>
      <div className="bg-navy-900 border border-navy-700 rounded-lg overflow-hidden">
        <DataTable data={items} columns={columns} searchKeys={['performanceEvaluationName', 'stageName', 'employeeName']} />
      </div>
    </div>
  );
}
