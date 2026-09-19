/**
 * LibroSphere Export & Print Utilities
 */

// Export Data to CSV file
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvContent = [
    headers.map(h => `"${h.replace(/"/g, '""')}"`).join(","),
    ...rows.map(row => 
      row.map(cell => {
        const val = cell === null || cell === undefined ? "" : String(cell);
        return `"${val.replace(/"/g, '""')}"`;
      }).join(",")
    )
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Interface for Printable Receipt / Loan Ticket
export interface LoanReceiptData {
  id: number | string;
  memberName: string;
  memberCode: string;
  bookTitle: string;
  bookAuthor: string;
  borrowDate: string;
  dueDate: string;
  status: string;
  fines?: number | string;
  libraryName?: string;
}

// Generate & Print Loan Receipt in a popup window
export function printLoanReceipt(data: LoanReceiptData) {
  const printWindow = window.open("", "_blank", "width=600,height=700");
  if (!printWindow) {
    alert("Please allow popups to print receipt.");
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Receipt - #${data.id} - LibroSphere</title>
        <style>
          body {
            font-family: 'Courier New', Courier, monospace;
            padding: 24px;
            color: #1e293b;
            max-width: 480px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 2px dashed #94a3b8;
            padding-bottom: 14px;
            margin-bottom: 16px;
          }
          .title {
            font-size: 20px;
            font-weight: bold;
            letter-spacing: 1px;
          }
          .subtitle {
            font-size: 11px;
            color: #64748b;
            margin-top: 4px;
          }
          .meta {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            margin-bottom: 12px;
          }
          .section {
            border-bottom: 1px dashed #cbd5e1;
            padding: 10px 0;
            font-size: 13px;
          }
          .row {
            display: flex;
            justify-content: space-between;
            margin: 5px 0;
          }
          .label {
            color: #64748b;
          }
          .val {
            font-weight: bold;
            text-align: right;
            max-width: 60%;
          }
          .footer {
            text-align: center;
            margin-top: 24px;
            font-size: 11px;
            color: #64748b;
            border-top: 2px dashed #94a3b8;
            padding-top: 14px;
          }
          .barcode {
            margin-top: 14px;
            text-align: center;
            letter-spacing: 4px;
            font-weight: bold;
            font-size: 14px;
            padding: 6px;
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">LIBROSPHERE LIBRARY</div>
          <div class="subtitle">Official Borrowing / Circulation Slip</div>
        </div>

        <div class="meta">
          <span>Receipt ID: #${data.id}</span>
          <span>Printed: ${new Date().toLocaleString("id-ID")}</span>
        </div>

        <div class="section">
          <div class="row">
            <span class="label">Member Name:</span>
            <span class="val">${data.memberName}</span>
          </div>
          <div class="row">
            <span class="label">Member Code:</span>
            <span class="val">${data.memberCode}</span>
          </div>
        </div>

        <div class="section">
          <div class="row">
            <span class="label">Book Title:</span>
            <span class="val">${data.bookTitle}</span>
          </div>
          <div class="row">
            <span class="label">Author:</span>
            <span class="val">${data.bookAuthor}</span>
          </div>
          <div class="row">
            <span class="label">Status:</span>
            <span class="val" style="text-transform: uppercase;">${data.status}</span>
          </div>
        </div>

        <div class="section">
          <div class="row">
            <span class="label">Checkout Date:</span>
            <span class="val">${data.borrowDate || "-"}</span>
          </div>
          <div class="row">
            <span class="label">Due Date:</span>
            <span class="val" style="color: #b91c1c;">${data.dueDate || "-"}</span>
          </div>
          ${data.fines ? `
          <div class="row">
            <span class="label">Fines / Penalty:</span>
            <span class="val" style="color: #b91c1c;">Rp ${Number(data.fines).toLocaleString("id-ID")}</span>
          </div>` : ''}
        </div>

        <div class="barcode">
          *LIB-${String(data.id).padStart(6, '0')}*
        </div>

        <div class="footer">
          <p>Please return the book on or before the due date.</p>
          <p>Late returns incur standard penalty per day.</p>
          <p style="margin-top: 6px;">Thank you for reading with LibroSphere!</p>
        </div>

        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
