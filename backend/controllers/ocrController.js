const Tesseract = require('tesseract.js');
const { parseReceiptText } = require('../utils/receiptOcrParser');

const LANG = process.env.OCR_LANG || 'eng';
/** PSM: 3=auto, 6=single block (neat thermal), 11=sparse (messy / scattered text). Default 11 for unstructured receipts. */
const PAGE_SEG_MODE = process.env.OCR_PSM || Tesseract.PSM.SPARSE_TEXT;

async function scanReceipt(req, res) {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ message: 'Image file is required (field name: image)' });
    }

    const {
      data: { text, confidence },
    } = await Tesseract.recognize(req.file.buffer, LANG, {
      logger: () => {},
      tessedit_pageseg_mode: PAGE_SEG_MODE,
    });

    const parsed = parseReceiptText(text);

    return res.json({
      ...parsed,
      confidence: typeof confidence === 'number' ? Math.round(confidence) : null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'OCR failed' });
  }
}

module.exports = {
  scanReceipt,
};
