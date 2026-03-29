const express = require('express');
const multer = require('multer');
const ocrController = require('../controllers/ocrController');
const authMiddleware = require('../middleware/authMiddleware');
const { checkRole } = require('../middleware/roleMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WebP, or GIF images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const router = express.Router();

router.post(
  '/receipt',
  authMiddleware,
  checkRole('employee', 'admin'),
  upload.single('image'),
  ocrController.scanReceipt
);

module.exports = router;
