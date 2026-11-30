require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('../server/routes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);
app.use('/', apiRoutes);

module.exports = app;
