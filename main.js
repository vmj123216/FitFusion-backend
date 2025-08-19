const express = require('express');
const cors = require('cors');
const ConnectDB = require('./db');
const dotenv = require('dotenv');
const router = require('./router');
const multer = require('multer');
const upload = multer(); // no storage config = memory + no file uploads

dotenv.config();
const app = express();

app.use(upload.none()); // Parse only text fields from form-data

const flash = require('connect-flash');
app.use(flash());

app.use(cors());

ConnectDB();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('view engine', 'ejs');

app.use('/', router);

const PORT = process.env.PORT;

app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
