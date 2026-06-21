const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcryptjs = require('bcryptjs');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'your_secret_key_change_in_production',
  resave: false,
  saveUninitialized: true,
  cookie: { 
    secure: false, 
    maxAge: 1000 * 60 * 60 * 24 // 24 sata
  }
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Baza podataka
const db = new sqlite3.Database('./auth.db', (err) => {
  if (err) {
    console.error('Greška pri otvaranju baze:', err);
    process.exit(1);
  }
  console.log('SQLite baza je otvorena');
  initializeDatabase();
});

// Inicijalizacija baze podataka
function initializeDatabase() {
  db.serialize(() => {
    // Tablica korisnika
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        is_admin INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tablica za logove (opciono)
    db.run(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        action TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    console.log('Baza podataka je inicijalizirana');
  });
}

// Validacija
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePassword(password) {
  return password.length >= 6;
}

function validateUsername(username) {
  return username.length >= 3 && /^[a-zA-Z0-9_]+$/.test(username);
}

// Middleware za provjeru autentifikacije
function isAuthenticated(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.redirect('/login');
  }
}

function isAdmin(req, res, next) {
  if (req.session.userId && req.session.isAdmin) {
    next();
  } else {
    res.status(403).render('error', { message: 'Nemate pristup ovoj stranici' });
  }
}

// Rute

// Početna stranica
app.get('/', (req, res) => {
  if (req.session.userId) {
    res.redirect('/profile');
  } else {
    res.redirect('/login');
  }
});

// Stranica za prijavu
app.get('/login', (req, res) => {
  if (req.session.userId) {
    res.redirect('/profile');
  } else {
    res.render('login', { error: null });
  }
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;

  // Validacija
  if (!email || !password) {
    return res.render('login', { error: 'Molimo unesite email i lozinku' });
  }

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err) {
      return res.render('login', { error: 'Greška u bazi podataka' });
    }

    if (!user) {
      return res.render('login', { error: 'Email ili lozinka su pogrešni' });
    }

    const passwordMatch = await bcryptjs.compare(password, user.password);

    if (!passwordMatch) {
      return res.render('login', { error: 'Email ili lozinka su pogrešni' });
    }

    // Uspješna prijava
    req.session.userId = user.id;
    req.session.email = user.email;
    req.session.username = user.username;
    req.session.firstName = user.first_name;
    req.session.isAdmin = user.is_admin;

    // Log
    db.run('INSERT INTO logs (user_id, action) VALUES (?, ?)', 
      [user.id, 'Login'], 
      (err) => {
        if (err) console.error('Greška pri logiranju:', err);
      }
    );

    res.redirect('/profile');
  });
});

// Stranica za registraciju
app.get('/register', (req, res) => {
  if (req.session.userId) {
    res.redirect('/profile');
  } else {
    res.render('register', { error: null });
  }
});

app.post('/register', (req, res) => {
  const { email, username, password, passwordConfirm, firstName, lastName } = req.body;

  // Validacija
  const errors = [];

  if (!email || !validateEmail(email)) {
    errors.push('Email nije validan');
  }
  if (!username || !validateUsername(username)) {
    errors.push('Korisničko ime mora sadržavati najmanje 3 karaktera i samo slova, brojeve ili _');
  }
  if (!password || !validatePassword(password)) {
    errors.push('Lozinka mora sadržavati najmanje 6 karaktera');
  }
  if (password !== passwordConfirm) {
    errors.push('Lozinke se ne poklapaju');
  }
  if (!firstName || !lastName) {
    errors.push('Molimo unesite ime i prezime');
  }

  if (errors.length > 0) {
    return res.render('register', { error: errors.join(', ') });
  }

  // Provjera ako korisnik postoji
  db.get('SELECT email FROM users WHERE email = ? OR username = ?', 
    [email, username], 
    async (err, row) => {
      if (err) {
        return res.render('register', { error: 'Greška u bazi podataka' });
      }

      if (row) {
        return res.render('register', { error: 'Email ili korisničko ime već postoje' });
      }

      // Hash lozinke
      const hashedPassword = await bcryptjs.hash(password, 8);

      db.run(
        'INSERT INTO users (email, username, password, first_name, last_name) VALUES (?, ?, ?, ?, ?)',
        [email, username, hashedPassword, firstName, lastName],
        function(err) {
          if (err) {
            return res.render('register', { error: 'Greška pri registraciji' });
          }

          res.render('register', { error: 'Uspješna registracija! Možete se sada prijaviti.' });
        }
      );
    }
  );
});

// Profil korisnika
app.get('/profile', isAuthenticated, (req, res) => {
  db.get('SELECT * FROM users WHERE id = ?', [req.session.userId], (err, user) => {
    if (err) {
      return res.render('error', { message: 'Greška pri učitavanju profila' });
    }

    res.render('profile', { user: user });
  });
});

// Ažuriranje profila
app.post('/profile/update', isAuthenticated, (req, res) => {
  const { firstName, lastName } = req.body;

  if (!firstName || !lastName) {
    return res.status(400).json({ error: 'Molimo unesite ime i prezime' });
  }

  db.run(
    'UPDATE users SET first_name = ?, last_name = ? WHERE id = ?',
    [firstName, lastName, req.session.userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Greška pri ažuriranju profila' });
      }

      req.session.firstName = firstName;
      res.json({ success: true, message: 'Profil je ažuriran' });
    }
  );
});

// Administratorska stranica
app.get('/admin', isAdmin, (req, res) => {
  db.all('SELECT * FROM users', (err, users) => {
    if (err) {
      return res.render('error', { message: 'Greška pri učitavanju korisnika' });
    }

    res.render('admin', { users: users });
  });
});

// Brisanje korisnika (admin)
app.post('/admin/delete/:id', isAdmin, (req, res) => {
  const userId = req.params.id;

  if (userId == req.session.userId) {
    return res.status(400).json({ error: 'Ne možete obrisati sebe' });
  }

  db.run('DELETE FROM users WHERE id = ?', [userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Greška pri brisanju korisnika' });
    }

    res.json({ success: true, message: 'Korisnik je obrisan' });
  });
});

// Promjena admin statusa
app.post('/admin/toggle-admin/:id', isAdmin, (req, res) => {
  const userId = req.params.id;

  db.get('SELECT is_admin FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Greška u bazi podataka' });
    }

    const newAdminStatus = user.is_admin ? 0 : 1;

    db.run('UPDATE users SET is_admin = ? WHERE id = ?', [newAdminStatus, userId], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Greška pri ažuriranju' });
      }

      res.json({ success: true, message: 'Admin status je ažuriran' });
    });
  });
});

// Odjava
app.get('/logout', (req, res) => {
  if (req.session.userId) {
    db.run('INSERT INTO logs (user_id, action) VALUES (?, ?)', 
      [req.session.userId, 'Logout'], 
      (err) => {
        if (err) console.error('Greška pri logiranju:', err);
      }
    );
  }

  req.session.destroy((err) => {
    if (err) {
      return res.render('error', { message: 'Greška pri odjavi' });
    }
    res.redirect('/login');
  });
});

// Stranica za greške
app.use((req, res) => {
  res.status(404).render('error', { message: 'Stranica nije pronađena' });
});

app.listen(PORT, () => {
  console.log(`Server je pokrenut na http://localhost:${PORT}`);
});
