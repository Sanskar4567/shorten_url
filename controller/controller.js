// controllers.js
const shortid = require('shortid');
const db = require('../models/db');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
// const AuthenticateToken = require('../')

dotenv.config();

// const hostUrl = process.env.HOST_URL;
const jwtSecret = process.env.JWT_SECRET;

exports.registerUser = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await db.execute('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword]);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: 'Username already exists' });
    } else {
      res.status(500).json({ error: 'Database error' });
    }
  }
};

exports.loginUser = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);

    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    // Generate a JWT token
    const token = jwt.sign({ id: user.id, username: user.username }, jwtSecret, { expiresIn: '1h' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
};

exports.shortenUrl = async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  let shortCode = shortid.generate();
  while (!/^[a-zA-Z0-9]/.test(shortCode)) {
    shortCode = shortid.generate();
  }

  const userId = req.user ? req.user.id : null;  

  try {
    await db.execute(
      'INSERT INTO urls (original_url, short_code, user_id) VALUES (?, ?, ?)', 
      [url, shortCode, userId]  
    );

    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;


    res.status(201).json({ shortUrl,userId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
};

exports.bulkShortenUrl = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'File is required' });
  }

  const fileContent = req.file.buffer.toString('utf-8');
  const urls = fileContent.split('\n').filter(Boolean);
  const results = [];
  const userId = req.user ? req.user.id : null;

  // Parsing BATCH_SIZE dynamically
  const BATCH_SIZE = parseInt(req.query.batchSize || req.body.batchSize || process.env.BATCH_SIZE || '1000', 10);

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Process URLs in batches
    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
      const batchUrls = urls.slice(i, i + BATCH_SIZE); // Take a batch of URLs

      const batchInsertPromises = batchUrls.map(async (url) => {
        let shortCode = shortid.generate();
        while (!/^[a-zA-Z0-9]/.test(shortCode)) {
          shortCode = shortid.generate();
        }
        const trimmedUrl = url.trim();

        await connection.execute(
          'INSERT INTO urls (original_url, short_code,user_id) VALUES (?, ?,?)',
          [trimmedUrl, shortCode,userId]
        );
        const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;

        results.push({ originalUrl: trimmedUrl, shortUrl,userId });
      });

      // Wait for the batch to complete
      await Promise.all(batchInsertPromises);
    }

    await connection.commit();
    res.json(results);
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ error: 'Database error', details: err.message });
  } finally {
    connection.release();
  }
};




// exports.bulkShortenUrl = async (req, res) => {
//   if (!req.file) {
//     return res.status(400).json({ error: 'File is required' });
//   }

//   const fileContent = req.file.buffer.toString('utf-8');
//   const urls = fileContent.split('\n').filter(Boolean);
//   const results = [];
//   // const userId = req.user ? req.user.id : null;

//   const connection = await db.getConnection();

//   try {
//     await connection.beginTransaction();

//     for (const url of urls) {
//       const shortCode = shortid.generate();

//       await connection.execute('INSERT INTO urls (original_url, short_code) VALUES (?, ?,?)', [url.trim(), shortCode]);
//       const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`

//       results.push({ originalUrl: url.trim(), shortUrl });
//     }

//     await connection.commit();
//     res.json(results);
//   } catch (err) {
//     await connection.rollback();
//     res.status(500).json({ error: 'Database error' });
//   } finally {
//     connection.release();
//   }
// };

// const CHUNK_SIZE = 500;  // Process URLs in batches of 500

// exports.bulkShortenUrl = async (req, res) => {
//   if (!req.file) {
//     return res.status(400).json({ error: 'File is required' });
//   }

//   const fileContent = req.file.buffer.toString('utf-8');
//   const urls = fileContent.split('\n').filter(Boolean);  // Remove empty lines
//   const results = [];
//   // const userId = req.user ? req.user.id : null;

//   const connection = await db.getConnection();

//   try {
//     await connection.beginTransaction();  // Start transaction

//     const processChunk = async (start, end) => {
//       const urlEntries = [];

//       for (let i = start; i < end; i++) {
//         const url = urls[i].trim();
//         const shortCode = shortid.generate();
//         const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
//         urlEntries.push([url, shortCode]);
//         results.push({ originalUrl: url, shortUrl });
//       }

//       // Perform batch insert for the chunk
//       await connection.query(
//         'INSERT INTO urls (original_url, short_code) VALUES ?',
//         [urlEntries]
//       );
//     };

//     // Process the file in chunks
//     for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
//       const chunkStart = i;
//       const chunkEnd = Math.min(i + CHUNK_SIZE, urls.length);
//       await processChunk(chunkStart, chunkEnd);  // Process each chunk
//     }

//     await connection.commit();  // Commit transaction
//     res.json(results);  // Return shortened URLs
//   } catch (err) {
//     console.error(err);
//     await connection.rollback();  // Rollback transaction on error
//     res.status(500).json({ error: 'Database error' });
//   } finally {
//     connection.release();  // Release connection
//   }
// };




exports.redirectUrl = async (req, res) => {
  const { code } = req.params;

  try {
    const [rows] = await db.execute('SELECT original_url FROM urls WHERE short_code = ?', [code]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'URL not found' });
    }
    res.redirect(rows[0].original_url);
  } catch (err) {
    console.log(err)
    res.status(500).json({ error: 'Database error' });
  }
};
