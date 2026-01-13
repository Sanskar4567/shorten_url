// app.js
const express = require('express');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const cors = require('cors')
// const routes = require('./routes');
 const setupSwagger = require('./swagger');
const pool = require('./models/db');
const router = require('./routes/route');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
// const corsOptions = {
//   origin: process.env.url,  
//   methods: ['GET', 'POST'],
//   allowedHeaders: ['Authorization', 'Content-Type']
// };

// app.use(cors(corsOptions))
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  next();
});

const swaggerDocument = require('./swagger.json');

// Inject the server URL dynamically from environment variables
swaggerDocument.servers = [
  {
    url: process.env.URL || 'http://localhost:3000',  // Use process.env.URL or fallback to localhost
    description: 'Dynamic server'
  }
];

// Setup Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// setupSwagger(app);
app.use('/', router);


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
