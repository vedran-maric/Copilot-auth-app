# Auth App - Web Aplikacija za Registraciju i Prijavu

Jednostavna web aplikacija za registraciju i prijavu korisnika sa administratorskom panelom, izrađena sa Node.js i SQLite bazom podataka.

## Značajke

✅ **Registracija korisnika** - Validacija emaila, korisničkog imena i lozinke  
✅ **Prijava korisnika** - Sigurna autentifikacija sa bcrypt hešovanjem  
✅ **Profil korisnika** - Pregled i ažuriranje korisničkih podataka  
✅ **Administratorska stranica** - Upravljanje korisnicima, dodijeljivanje admin uloga  
✅ **SQLite baza podataka** - Jednostavna, bez potrebe za vanjskim serverima  
✅ **Session upravljanje** - Sigurne korisničke sesije  
✅ **Responsive dizajn** - Radi na desktop i mobilnim uređajima  

## Tehnologije

- **Backend**: Node.js + Express.js
- **Baza podataka**: SQLite3
- **Template engine**: EJS
- **Sigurnost**: bcryptjs (hešovanje lozinki)
- **Session upravljanje**: express-session
- **Frontend**: HTML, CSS, JavaScript

## Instalacija

### Preduvjeti
- Node.js (v14+)
- npm

### Koraci

1. **Klonirajte repozitorij**
   ```bash
   git clone https://github.com/vedran-maric/Copilot-auth-app.git
   cd Copilot-auth-app
   ```

2. **Instalirajte dependencije**
   ```bash
   npm install
   ```

3. **Pokrenite aplikaciju**
   ```bash
   npm start
   ```

4. **Otvorite u pregledniku**
   ```
   http://localhost:3000
   ```

## Korištenje

### Registracija
1. Idite na `/register`
2. Unesite email, korisničko ime, ime, prezime i lozinku
3. Validacija će provjeriti:
   - Email format
   - Korisničko ime (min. 3 karaktera, samo alfanumerički)
   - Lozinka (min. 6 karaktera)
   - Podudaranje lozinki

### Prijava
1. Idite na `/login`
2. Unesite email i lozinku
3. Nakon uspješne prijave, preusmjeriće vas na profil

### Profil
- Pregled svih korisničkih podataka
- Ažuriranje imena i prezimena
- Opcija za odjavu

### Administracija (samo za admin korisnike)
1. Kliknite na "Administracija" iz profila
2. Mogućnosti:
   - Pregled svih korisnika
   - Brisanje korisnika
   - Dodijeljivanje/uklanjanje admin uloge

## Struktura projekta

```
auth-app/
├── server.js              # Glavni serverski file
├── package.json           # Dependencije
├── auth.db               # SQLite baza (kreira se automatski)
├── public/
│   └── style.css         # CSS stilovi
├── views/
│   ├── login.ejs         # Stranica za prijavu
│   ├── register.ejs      # Stranica za registraciju
│   ├── profile.ejs       # Korisničkov profil
│   ├── admin.ejs         # Administratorska stranica
│   └── error.ejs         # Stranica za greške
└── README.md             # Ova datoteka
```

## Sigurnosne napomene

⚠️ **Za produkciju:**

1. Promijenite `secret` u `express-session` konfiguraciji
2. Koristite HTTPS umjesto HTTP
3. Postavite `secure: true` u cookie postavkama
4. Koristite environment varijable za osjetljive podatke
5. Dodajte CSRF zaštitu
6. Implementirajte rate limiting
7. Koristite produkcijsku bazu (PostgreSQL, MySQL)

## Environment varijable

Zamijenite u `server.js`:

```javascript
// Prije:
secret: 'your_secret_key_change_in_production'

// Kasnije:
secret: process.env.SESSION_SECRET
```

I kreirajte `.env` datoteku:
```
SESSION_SECRET=your_very_secret_key_here
PORT=3000
```

## API Endpointi

### Javni
- `GET /` - Preusmjeravanje na login/profil
- `GET /login` - Stranica za prijavu
- `POST /login` - Obrada prijave
- `GET /register` - Stranica za registraciju
- `POST /register` - Obrada registracije
- `GET /logout` - Odjava

### Zaštićeni (zahtijevaju prijavu)
- `GET /profile` - Korisničkov profil
- `POST /profile/update` - Ažuriranje profila

### Admin (zahtijevaju admin pristup)
- `GET /admin` - Administratorska stranica
- `POST /admin/delete/:id` - Brisanje korisnika
- `POST /admin/toggle-admin/:id` - Promjena admin statusa

## Testiranje

Test korisnik (kreirajte prvi korisnik preko registracije):

```
Email: test@example.com
Korisničko ime: testuser
Lozinka: password123
Ime: Test
Prezime: User
```

Za admin pristup, koristite administratorsku stranicu da dodijelite admin ulogu prvom korisniku.

## Debugging

Za detaljnije logove, dodajte u `server.js`:

```javascript
db.configure('busyTimeout', 5000);
db.on('profile', (sql, time) => {
  console.log(`SQL execution time: ${time}ms`);
  console.log(`Query: ${sql}`);
});
```

## Licenca

MIT

## Autor

Vedran Marić
