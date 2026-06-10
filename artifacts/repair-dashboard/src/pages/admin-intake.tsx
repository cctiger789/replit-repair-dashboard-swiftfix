import AdminWorkflow from "./admin-workflow";

export default function AdminIntake() {
  return (
    <AdminWorkflow
      title="Device Intake"
      description="Mark incoming shipments as received and ready for queue."
      filterStatus="pending"
      actionStatus="received"
      actionLabel="Mark Received"
    />
  );
}