import PDFDocument from 'pdfkit';

export type ReceiptData = {
  receiptNo: string;
  issuedAt: Date;
  payerName: string;
  payerEmail?: string | null;
  reference: string;
  amount: number;
  currency: string;
  purpose: string;
  itemLabel: string;
  status: string;
};

export class ReceiptsService {
  createReceiptPdf(data: ReceiptData): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(18).text('Almonan Institute', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text('Payment Receipt', { align: 'center' });
      doc.moveDown(1);

      doc.fontSize(11);
      doc.text(`Receipt No: ${data.receiptNo}`);
      doc.text(`Issued At: ${data.issuedAt.toISOString()}`);
      doc.text(`Reference: ${data.reference}`);
      doc.text(`Status: ${data.status}`);
      doc.moveDown(0.8);

      doc.text(`Payer: ${data.payerName}`);
      if (data.payerEmail) doc.text(`Email: ${data.payerEmail}`);
      doc.moveDown(0.8);

      doc.text(`Purpose: ${data.purpose}`);
      doc.text(`Item: ${data.itemLabel}`);
      doc.moveDown(0.8);

      doc.fontSize(14).text(`Amount Paid: ${data.currency} ${data.amount.toLocaleString()}`, { align: 'left' });
      doc.moveDown(2);

      doc.fontSize(10).text('Thank you for your payment.', { align: 'center' });
      doc.end();
    });
  }
}
