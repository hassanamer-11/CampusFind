-- CampusFind schema (SQLite)
CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT NOT NULL,roll TEXT,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT CHECK(role IN('student','admin')));
CREATE TABLE items(id TEXT PRIMARY KEY,title TEXT NOT NULL,type TEXT CHECK(type IN('Lost','Found')),category TEXT,location TEXT,date TEXT,description TEXT,contact TEXT,clue TEXT,status TEXT,reporterId TEXT REFERENCES users(id),reporterName TEXT,image TEXT);
CREATE TABLE claims(id TEXT PRIMARY KEY,itemId TEXT REFERENCES items(id),claimantId TEXT REFERENCES users(id),claimantName TEXT,proof TEXT,contact TEXT,status TEXT,createdAt TEXT);
CREATE TABLE history(id INTEGER PRIMARY KEY AUTOINCREMENT,itemId TEXT REFERENCES items(id),at TEXT,action TEXT);
