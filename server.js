const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const session = require('express-session');

const app = express();
const PORT = 3000;

// Paths
const DATA_DIR = path.join(__dirname, 'data', 'active');
const ARCHIVE_DIR = path.join(__dirname, 'data', 'archived');
const SUMMARY_FILE = path.join(__dirname, 'clients.json');
const ARCHIVE_SUMMARY_FILE = path.join(__dirname, 'clients-archived.json');

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ARCHIVE_DIR)) fs.mkdirSync(ARCHIVE_DIR, { recursive: true });

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Session Configuration
app.use(session({
    secret: 'ak-systems-secret-key', // In prod, use env var
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set to true if using HTTPS
}));

// Middleware to check auth
const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

// --- HELPERS ---

// Read Summary List
const readSummary = () => {
    if (!fs.existsSync(SUMMARY_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(SUMMARY_FILE));
    } catch (e) {
        return [];
    }
};

// Write Summary List
const writeSummary = (data) => {
    fs.writeFileSync(SUMMARY_FILE, JSON.stringify(data, null, 2));
};

// Read Archive Summary List
const readArchiveSummary = () => {
    if (!fs.existsSync(ARCHIVE_SUMMARY_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(ARCHIVE_SUMMARY_FILE));
    } catch (e) {
        return [];
    }
};

// Write Archive Summary List
const writeArchiveSummary = (data) => {
    fs.writeFileSync(ARCHIVE_SUMMARY_FILE, JSON.stringify(data, null, 2));
};

// Read Client Detail
const readClientDetail = (id) => {
    const activePath = path.join(DATA_DIR, `${id}.json`);
    if (fs.existsSync(activePath)) {
        return JSON.parse(fs.readFileSync(activePath));
    }
    const archivedPath = path.join(ARCHIVE_DIR, `${id}.json`);
    if (fs.existsSync(archivedPath)) {
        return JSON.parse(fs.readFileSync(archivedPath));
    }
    return null;
};

// Write Client Detail
const writeClientDetail = (client) => {
    const filePath = path.join(DATA_DIR, `${client.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(client, null, 2));
};

// Move to Archive
const archiveClientFile = (id) => {
    const activePath = path.join(DATA_DIR, `${id}.json`);
    const archivedPath = path.join(ARCHIVE_DIR, `${id}.json`);
    if (fs.existsSync(activePath)) {
        fs.renameSync(activePath, archivedPath);
    }
};

// Migration Logic
const migrateData = () => {
    const summary = readSummary();
    if (summary.length > 0) {
        // Check if data dir is empty (to avoid re-migrating if already done but summary kept)
        // Actually, we should check if files exist for the clients in summary.
        let migratedCount = 0;
        summary.forEach(client => {
            const filePath = path.join(DATA_DIR, `${client.id}.json`);
            if (!fs.existsSync(filePath)) {
                // Create individual file
                // Ensure new fields exist with default values if missing
                const detailedClient = {
                    ...client,
                    ownerName: client.ownerName || '',
                    contractRate: client.contractRate || '',
                    description: client.description || '',
                    email: client.email || '',
                    mobileNumber: client.mobileNumber || ''
                };
                writeClientDetail(detailedClient);
                migratedCount++;
            }
        });
        if (migratedCount > 0) {
            console.log(`Migrated ${migratedCount} clients to individual files.`);
        }
    }
};

// Run migration on startup
migrateData();

// Helper to auto-renew billing dates (Logic kept from original)
const autoRenewBillingDates = (client) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const contractEnd = new Date(client.contractEnd);
    const isContractActive = today <= contractEnd;

    if (!isContractActive) return client;

    let updated = false;

    if (client.billingDate) {
        let billingDate = new Date(client.billingDate);
        while (billingDate < today) {
            billingDate.setMonth(billingDate.getMonth() + 1);
            updated = true;
        }
        if (updated) {
            client.billingDate = billingDate.toISOString().split('T')[0];
        }
    }

    if (client.dueDate) {
        let dueDate = new Date(client.dueDate);
        while (dueDate < today) {
            dueDate.setMonth(dueDate.getMonth() + 1);
            updated = true;
        }
        if (updated) {
            client.dueDate = dueDate.toISOString().split('T')[0];
        }
    }

    return client;
};

// --- ENDPOINTS ---

// Login Endpoint
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
        req.session.user = { username: 'admin' };
        res.json({ message: 'Login successful' });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// Logout Endpoint
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logout successful' });
});

// GET all clients (Summary)
app.get('/api/clients', isAuthenticated, (req, res) => {
    let clients = readSummary();

    // Auto-renew logic needs to update both summary and detail if changed
    // For performance, we might only check this when accessing detail, 
    // BUT the list view shows status/due dates, so we must check here.
    // Optimization: Only update if changed.

    let needsUpdate = false;
    clients = clients.map(client => {
        const original = JSON.stringify(client);
        const renewed = autoRenewBillingDates({ ...client }); // Clone to avoid ref issues
        if (JSON.stringify(renewed) !== original) {
            needsUpdate = true;
            // Also update the detail file
            const detail = readClientDetail(client.id);
            if (detail) {
                const renewedDetail = autoRenewBillingDates(detail);
                writeClientDetail(renewedDetail);
            }
        }
        return renewed;
    });

    if (needsUpdate) {
        writeSummary(clients);
    }

    // Search
    const query = req.query.q;
    if (query) {
        const lowerQuery = query.toLowerCase();
        clients = clients.filter(client =>
            client.name.toLowerCase().includes(lowerQuery)
        );
    }

    // Sort
    clients.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    const results = {};
    results.total = clients.length;
    results.page = page;
    results.totalPages = Math.ceil(clients.length / limit);
    results.data = clients.slice(startIndex, endIndex);

    res.json(results);
});

// GET archived clients
app.get('/api/clients/archived', isAuthenticated, (req, res) => {
    const archivedClients = readArchiveSummary();
    archivedClients.sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt));
    res.json(archivedClients);
});

// GET single client
app.get('/api/clients/:id', isAuthenticated, (req, res) => {
    const client = readClientDetail(req.params.id);
    if (!client) {
        return res.status(404).json({ error: 'Client not found' });
    }
    res.json(client);
});

// POST new client
app.post('/api/clients', isAuthenticated, (req, res) => {
    const newClient = req.body;
    if (!newClient.name || !newClient.contractStart) {
        return res.status(400).json({ error: 'Name and Contract Start Date are required' });
    }

    const id = Date.now().toString();
    const timestamp = new Date().toISOString();

    const fullClient = {
        ...newClient,
        id,
        createdAt: timestamp,
        updatedAt: timestamp
    };

    // Write detail
    writeClientDetail(fullClient);

    // Update summary (exclude heavy fields if any, but for now we keep most)
    // We can exclude description to save space in summary
    const summaryClient = { ...fullClient };
    delete summaryClient.description;

    const summary = readSummary();
    summary.push(summaryClient);
    writeSummary(summary);

    res.status(201).json(fullClient);
});

// PUT update client
app.put('/api/clients/:id', isAuthenticated, (req, res) => {
    const id = req.params.id;
    const updatedData = req.body;

    const existingClient = readClientDetail(id);
    if (!existingClient) {
        return res.status(404).json({ error: 'Client not found' });
    }

    const fullClient = {
        ...existingClient,
        ...updatedData,
        id: id, // Ensure ID doesn't change
        createdAt: existingClient.createdAt, // Ensure createdAt doesn't change
        updatedAt: new Date().toISOString()
    };

    // Write detail
    writeClientDetail(fullClient);

    // Update summary
    const summary = readSummary();
    const index = summary.findIndex(c => c.id === id);
    if (index !== -1) {
        const summaryClient = { ...fullClient };
        delete summaryClient.description;
        summary[index] = summaryClient;
        writeSummary(summary);
    }

    res.json(fullClient);
});

// DELETE client (archive)
app.delete('/api/clients/:id', isAuthenticated, (req, res) => {
    const id = req.params.id;
    const client = readClientDetail(id);

    if (!client) {
        return res.status(404).json({ error: 'Client not found' });
    }

    // Mark as archived
    client.archivedAt = new Date().toISOString();

    // Move file
    // We need to write the file to archive dir first
    const archivedPath = path.join(ARCHIVE_DIR, `${id}.json`);
    fs.writeFileSync(archivedPath, JSON.stringify(client, null, 2));

    // Remove from active dir
    const activePath = path.join(DATA_DIR, `${id}.json`);
    if (fs.existsSync(activePath)) {
        fs.unlinkSync(activePath);
    }

    // Update summaries
    const summary = readSummary();
    const newSummary = summary.filter(c => c.id !== id);
    writeSummary(newSummary);

    const archiveSummary = readArchiveSummary();
    const summaryClient = { ...client };
    delete summaryClient.description;
    archiveSummary.push(summaryClient);
    writeArchiveSummary(archiveSummary);

    res.json({ message: 'Client archived successfully' });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
