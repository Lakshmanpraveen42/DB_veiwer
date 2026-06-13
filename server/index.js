const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { 
  getPostgresMetadata, 
  getPostgresData, 
  updatePostgresData,
  getQdrantMetadata, 
  getQdrantData,
  updateQdrantData
} = require('./db');
const { 
  createUser, 
  getUserByUsername, 
  addConnection, 
  getConnections, 
  getConnectionById,
  deleteConnection
} = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_for_dev_only';

// --- Auth Endpoints ---

app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const existingUser = await getUserByUsername(username);
    if (existingUser) return res.status(400).json({ error: 'Username already exists' });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    
    const user = await createUser(username, hash);
    
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    const user = await getUserByUsername(username);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Middleware ---

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
}

// Apply authentication middleware to all routes below this line
app.use('/api', authenticateToken);

// Connection Endpoints
app.get('/api/connections', async (req, res) => {
  try {
    const connections = await getConnections(req.user.id);
    // Don't send passwords back to the frontend
    const safeConnections = connections.map(c => {
      if (c.type === 'postgres') {
        const { password, ...rest } = c.config;
        return { id: c.id, type: c.type, config: rest };
      }
      return c;
    });
    res.json(safeConnections);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/connections', async (req, res) => {
  try {
    const { type, config } = req.body;
    const connection = await addConnection(req.user.id, type, config);
    
    // For security, do not return the password
    if (connection.type === 'postgres') {
        delete connection.config.password;
    }
    
    res.json(connection);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/connections/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await deleteConnection(req.user.id, id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Connection not found' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PostGres Endpoints
app.post('/api/postgres/metadata', async (req, res) => {
  try {
    const { connectionId } = req.body;
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const metadata = await getPostgresMetadata(connection.config);
    res.json(metadata);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/postgres/data', async (req, res) => {
  const { connectionId, schema, table } = req.body;
  try {
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const data = await getPostgresData(connection.config, schema, table);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/postgres/update', async (req, res) => {
  const { connectionId, schema, table, oldRow, newRow } = req.body;
  try {
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const rowsAffected = await updatePostgresData(connection.config, schema, table, oldRow, newRow);
    res.json({ rowsAffected });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Qdrant Endpoints
app.post('/api/qdrant/metadata', async (req, res) => {
  try {
    const { connectionId } = req.body;
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const metadata = await getQdrantMetadata(connection.config);
    res.json(metadata);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/qdrant/data', async (req, res) => {
  const { connectionId, collection } = req.body;
  try {
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const data = await getQdrantData(connection.config, collection);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/qdrant/update', async (req, res) => {
  const { connectionId, collection, id, payload } = req.body;
  try {
    const connection = await getConnectionById(req.user.id, connectionId);
    if (!connection) return res.status(404).json({ error: 'Connection not found' });

    const result = await updateQdrantData(connection.config, collection, id, payload);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
