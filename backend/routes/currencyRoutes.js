const express = require('express');
const currencyController = require('../controllers/currencyController');

const router = express.Router();

router.get('/convert', currencyController.convert);
router.get('/countries', currencyController.getCountries);

module.exports = router;
