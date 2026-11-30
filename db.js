// db.js - opens the sqlite file and makes sure the tables exist
// uses node's built-in sqlite module, so there is nothing extra to install

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

// the database lives in a real file, so data survives a restart
const dataFolder = path.join(__dirname, "data");
fs.mkdirSync(dataFolder, { recursive: true });

const db = new DatabaseSync(path.join(dataFolder, "envision.db"));

// sqlite only checks foreign keys when this is turned on
db.exec("PRAGMA foreign_keys = ON;");

// create the tables if they are not there yet
const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
db.exec(schema);

module.exports = db;
