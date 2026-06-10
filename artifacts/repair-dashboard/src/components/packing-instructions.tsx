import { Button } from "@/components/ui/button";

export function PackingInstructions({ orderNumber, customerName }: { orderNumber: string; customerName: string }) {
  function handlePrint() {
    window.print();
  }

  return (
    <div className="border rounded-lg p-6 bg-card print:border-0" id="packing-sheet">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-lg font-bold">SwiftFix Device Intake Sheet</h2>
          <p className="text-sm text-muted-foreground">Print and include inside your package</p>
        </div>
        <Button variant="outline" size="sm" onClick={handlePrint} className="print:hidden">
          Print
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm mb-4">
        <div><dt className="text-muted-foreground">Order #</dt><dd className="font-mono font-medium">{orderNumber}</dd></div>
        <div><dt className="text-muted-foreground">Customer</dt><dd className="font-medium">{customerName}</dd></div>
      </dl>
      <ol className="list-decimal list-inside space-y-2 text-sm">
        <li>Power off your device and remove SIM card if applicable.</li>
        <li>Place device in a padded mailer or small box with bubble wrap.</li>
        <li>Include this sheet (or write your order number on a note).</li>
        <li>Ship to: <strong>SwiftFix Repairs, 123 Repair Lane, Austin, TX 78701</strong></li>
        <li>Use any carrier with tracking — keep your receipt until delivery is confirmed.</li>
      </ol>
      <p className="text-xs text-muted-foreground mt-4">
        Track your repair at: {window.location.origin}/track/{orderNumber}
      </p>
    </div>
  );
}