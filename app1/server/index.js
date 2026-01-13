const express = require("express");
const { neon } = require("@neondatabase/serverless");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");

const app = express();
const PORT = 3000;

const DATABASE_URL = 'postgresql://neondb_owner:npg_ebr5KjhxJZn4@ep-patient-rice-a4zivmb8-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const JWT_SECRET = "secret"
const sql = neon(DATABASE_URL);
const pool = new Pool({
    connectionString: DATABASE_URL
});

app.use(cors());
app.use(express.json());

app.post("/register", async (req, res) => {
    const { username, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    try {
        const result = await pool.query(
            "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username",
            [username, hash]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post("/login", async (req, res) => {
    const { username, password } = req.body;
    const result = await pool.query("SELECT * FROM users WHERE username=$1", [username]);
    const user = result.rows[0];
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id, username: user.username, role:user.role }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token });
});

app.get("/version", async (req, res) => {
    try {
        const result = await sql`SELECT version()`;
        const { version } = result[0];
        res.json({ version });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/games", authMiddleware, async (req, res) => {
    const { winner } = req.body;
    try {
        const result = await sql`
      INSERT INTO games (winner, user_id) VALUES (${winner}, ${req.user.id})
      RETURNING *
    `;
        res.json(result[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }

});

app.delete("/games-delete", authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const result = await sql`
      DELETE FROM GAMES;
    `;
        res.json(result[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
})

app.get("/results", authMiddleware, async (req, res) => {
    try {
        const result = await sql`
            SELECT winner, COUNT(*) AS count
            FROM games
            WHERE user_id = ${req.user.id}
            GROUP BY winner
        `;
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


function authMiddleware(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Missing token" });

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        req.user = payload;
        next();
    } catch {
        res.status(401).json({ error: "Invalid token" });
    }
}

function requireRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) {
            return res.sendStatus(403);
        }
        next();
    };
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
