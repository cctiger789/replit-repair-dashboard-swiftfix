import AdminWorkflow from "./admin-workflow";

export default function AdminQC() {
  return (
    <AdminWorkflow
      title="Quality Check"
      description="Run QC checklist and advance devices that pass inspection."
      filterStatus="quality_check"
      actionStatus="completed"
      actionLabel="Pass QC"
    />
  );
}