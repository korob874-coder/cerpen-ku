const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const WebSocket = require('ws');
const http = require('http');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(express.json());
app.use(express.static('.'));
app.use('/uploads', express.static('uploads'));

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const upload = multer({ storage: storage });

// Data storage (in production, use database)
const dataFile = path.join(__dirname, 'data', 'cerpen.json');

// Helper functions
function readData() {
    try {
        const data = fs.readFileSync(dataFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return { cerpen: [], comments: {} };
    }
}

function writeData(data) {
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

// WebSocket for real-time comments
wss.on('connection', function connection(ws) {
    console.log('Client connected');
    
    ws.on('close', function() {
        console.log('Client disconnected');
    });
});

function broadcastComment(cerpenId) {
    wss.clients.forEach(function each(client) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
                type: 'new_comment',
                cerpenId: cerpenId
            }));
        }
    });
}

// API Routes
// Get all cerpen
app.get('/api/cerpen', (req, res) => {
    const data = readData();
    res.json(data.cerpen);
});

// Get single cerpen
app.get('/api/cerpen/:id', (req, res) => {
    const data = readData();
    const cerpen = data.cerpen.find(c => c.id === parseInt(req.params.id));
    
    if (cerpen) {
        cerpen.comments = data.comments[req.params.id] || [];
        res.json(cerpen);
    } else {
        res.status(404).json({ error: 'Cerpen tidak ditemukan' });
    }
});

// Add new cerpen
app.post('/api/cerpen', upload.single('image'), (req, res) => {
    const data = readData();
    const { title, genre, content } = req.body;
    
    const newCerpen = {
        id: Date.now(),
        title,
        genre,
        content,
        excerpt: content.substring(0, 150) + '...',
        image: '/uploads/' + req.file.filename,
        date: new Date().toISOString()
    };
    
    data.cerpen.unshift(newCerpen);
    writeData(data);
    
    res.json({ success: true, cerpen: newCerpen });
});

// Get comments for cerpen
app.get('/api/cerpen/:id/comments', (req, res) => {
    const data = readData();
    const comments = data.comments[req.params.id] || [];
    res.json(comments);
});

// Add comment to cerpen
app.post('/api/cerpen/:id/comments', (req, res) => {
    const data = readData();
    const { name, text } = req.body;
    
    if (!data.comments[req.params.id]) {
        data.comments[req.params.id] = [];
    }
    
    const newComment = {
        id: Date.now(),
        name,
        text,
        date: new Date().toISOString()
    };
    
    data.comments[req.params.id].push(newComment);
    writeData(data);
    
    // Broadcast new comment
    broadcastComment(req.params.id);
    
    res.json({ success: true, comment: newComment });
});

// Anti-spam middleware (simple version)
const commentCooldown = new Map();
app.use('/api/cerpen/:id/comments', (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();
    const lastComment = commentCooldown.get(ip);
    
    if (lastComment && (now - lastComment) < 30000) { // 30 second cooldown
        return res.status(429).json({ error: 'Tunggu 30 detik sebelum mengirim komentar lagi' });
    }
    
    commentCooldown.set(ip, now);
    next();
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'about.html'));
});

// Create necessary directories
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}
if (!fs.existsSync('data')) {
    fs.mkdirSync('data');
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
