


const express = require('express');
const multer = require('multer');
const controllers = require('../controller/controller');
const { AuthenticateToken } = require('../middleware/AuthenticateToken');



const router = express.Router();
const upload = multer();



router.post('/register',controllers.registerUser)


router.post('/login', controllers.loginUser);





 
router.post('/shorten',AuthenticateToken, controllers.shortenUrl);


router.post('/shorten/bulk',AuthenticateToken, upload.single('file'), controllers.bulkShortenUrl);


router.get('/:code', controllers.redirectUrl);


module.exports = router;
