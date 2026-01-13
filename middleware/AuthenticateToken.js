// const shortid = require('shortid');
// const db = require('../models/db');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

dotenv.config();
const jwtSecret = process.env.JWT_SECRET;

exports.AuthenticateToken = (req, res, next) => {
  const authHeader = req.header('Authorization');
  
  if (!authHeader) {
    console.log('Authorization header is missing');
    req.user = null; 
    return next(); // Continue even if token is not provided
  }
    // console.log(req.header);
    
    const token = req.header('Authorization') && req.header('Authorization').split(' ')[1];
    // const token = req.header('Authorization');
  console.log(token);
  
    if (!token) {
      req.user = null; 
      return next();
    }
  
    try {
      const decoded = jwt.verify(token,jwtSecret);
      req.user = decoded; 
      console.log('Token is valid, decoded user:', req.user)
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };