"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceiptsService = void 0;
const pdfkit_1 = require("pdfkit");
class ReceiptsService {
    createReceiptPdf(data) {
        return new Promise((resolve) => {
            const doc = new pdfkit_1.default({ size: 'A4', margin: 50 });
            const chunks = [];
            doc.on('data', (c) => chunks.push(c));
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
            if (data.payerEmail)
                doc.text(`Email: ${data.payerEmail}`);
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
exports.ReceiptsService = ReceiptsService;
//# sourceMappingURL=receipts.service.js.map