const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const DB_PATH = path.join(__dirname, 'db.json');
const PORT = process.env.PORT || 3000;

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(data));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function nextId(collection) {
  return `${collection}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function filterCollection(items, query) {
  return items.filter((item) =>
    Object.entries(query).every(([key, value]) => String(item[key]) === String(value))
  );
}

function getCollectionName(pathname) {
  const map = {
    '/profiles': 'profiles',
    '/universities': 'universities',
    '/studyGroups': 'studyGroups',
    '/groupMemberships': 'groupMemberships',
    '/studySessions': 'studySessions',
    '/messages': 'messages',
    '/userStats': 'userStats',
    '/users': 'users'
  };

  return map[pathname] ?? null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'POST' && pathname === '/auth/login') {
      const body = await parseBody(req);
      const db = readDb();
      const user = db.users.find(
        (entry) => entry.email === String(body.email ?? '').toLowerCase() && entry.password === body.password
      );

      if (!user) {
        sendJson(res, 401, { message: 'Invalid email or password.' });
        return;
      }

      const profile = db.profiles.find((entry) => entry.userId === user.id);
      if (!profile) {
        sendJson(res, 403, {
          message: 'Your account exists, but your profile is not complete. Finish onboarding before logging in.'
        });
        return;
      }

      sendJson(res, 200, {
        token: `sc-token-${user.id}`,
        user: { id: user.id, email: user.email, fullName: user.fullName },
        hasProfile: true
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/auth/signup') {
      const body = await parseBody(req);
      const db = readDb();
      const email = String(body.email ?? '').toLowerCase();

      if (!body.fullName || !email || !body.password) {
        sendJson(res, 400, { message: 'Full name, email, and password are required.' });
        return;
      }

      if (db.users.some((entry) => entry.email === email)) {
        sendJson(res, 409, { message: 'An account with this email already exists.' });
        return;
      }

      const user = {
        id: `user-${db.users.length + 1}`,
        email,
        password: body.password,
        fullName: String(body.fullName).trim(),
        createdAt: new Date().toISOString()
      };

      db.users.push(user);
      writeDb(db);

      sendJson(res, 201, {
        token: `sc-token-${user.id}`,
        user: { id: user.id, email: user.email, fullName: user.fullName },
        hasProfile: false,
        onboardingRequired: true,
        message: 'Complete your profile to activate login.'
      });
      return;
    }

    const collectionName = getCollectionName(pathname);
    if (!collectionName) {
      sendJson(res, 404, { message: 'Not found' });
      return;
    }

    const db = readDb();
    const query = Object.fromEntries(url.searchParams.entries());

    if (req.method === 'GET') {
      const items = filterCollection(db[collectionName] ?? [], query);
      sendJson(res, 200, items);
      return;
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      const item = { id: nextId(collectionName), ...body };
      db[collectionName].push(item);
      writeDb(db);
      sendJson(res, 201, item);
      return;
    }

    sendJson(res, 405, { message: 'Method not allowed' });
  } catch (error) {
    sendJson(res, 500, { message: 'Server error', detail: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`StudyCircle API running at http://localhost:${PORT}`);
});
