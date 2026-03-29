const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const companyId = req.user?.company_id;
    if (!companyId) {
      return cb(new Error('Unauthorized'));
    }
    const dir = path.join(UPLOAD_ROOT, 'expenses', String(companyId));
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '') || '.bin';
    const safeExt = ext.length > 10 ? '.bin' : ext;
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok =
      /^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.mimetype) ||
      file.mimetype === 'application/pdf';
    if (!ok) {
      const err = new Error('Receipt must be an image (JPEG, PNG, WebP, GIF) or PDF');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

/** Only run multer when client sends multipart (so JSON body still works). */
function conditionalReceiptUpload(req, res, next) {
  const ct = req.headers['content-type'] || '';
  if (ct.includes('multipart/form-data')) {
    return upload.single('receipt')(req, res, next);
  }
  next();
}

function relativePathFromFile(req, file) {
  if (!file) return null;
  const companyId = req.user.company_id;
  return path.join('expenses', String(companyId), file.filename).replace(/\\/g, '/');
}

module.exports = {
  conditionalReceiptUpload,
  relativePathFromFile,
  UPLOAD_ROOT,
};
