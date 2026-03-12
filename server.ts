import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("instamart.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mobile TEXT UNIQUE,
    name TEXT,
    address TEXT,
    password TEXT,
    role TEXT DEFAULT 'customer'
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    image_url TEXT,
    is_available INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    total_amount REAL,
    status TEXT DEFAULT 'pending',
    payment_method TEXT DEFAULT 'UPI',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    product_id INTEGER,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  -- Seed initial data if empty
  INSERT OR IGNORE INTO settings (key, value) VALUES ('upi_id', 'yourname@upi');
`);

// Migration: Add columns if they don't exist
const tableInfo = db.prepare("PRAGMA table_info(users)").all() as any[];
if (!tableInfo.some(col => col.name === 'address')) {
  db.exec("ALTER TABLE users ADD COLUMN address TEXT");
}
if (!tableInfo.some(col => col.name === 'password')) {
  db.exec("ALTER TABLE users ADD COLUMN password TEXT");
}

const productInfo = db.prepare("PRAGMA table_info(products)").all() as any[];
if (!productInfo.some(col => col.name === 'is_available')) {
  db.exec("ALTER TABLE products ADD COLUMN is_available INTEGER DEFAULT 1");
}

const orderInfo = db.prepare("PRAGMA table_info(orders)").all() as any[];
if (!orderInfo.some(col => col.name === 'payment_method')) {
  db.exec("ALTER TABLE orders ADD COLUMN payment_method TEXT DEFAULT 'UPI'");
}

const app = express();
app.use(express.json());

// API Routes
app.post("/api/auth/login", (req, res) => {
  const { mobile, name, address } = req.body;
  let user = db.prepare("SELECT * FROM users WHERE mobile = ?").get(mobile);
  
  if (!user) {
    db.prepare("INSERT INTO users (mobile, name, address, role) VALUES (?, ?, ?, ?)").run(mobile, name, address, 'customer');
    user = db.prepare("SELECT * FROM users WHERE mobile = ?").get(mobile);
  } else {
    // Update info if user exists
    db.prepare("UPDATE users SET name = ?, address = ? WHERE mobile = ?").run(name, address, mobile);
    user = db.prepare("SELECT * FROM users WHERE mobile = ?").get(mobile);
  }
  res.json(user);
});

app.post("/api/auth/admin-login", (req, res) => {
  const { username, password } = req.body;
  
  // Simple hardcoded admin check for this demo
  // In a real app, you'd check the DB
  if (username === 'admin' && password === 'admin123') {
    let user = db.prepare("SELECT * FROM users WHERE mobile = ?").get('admin');
    if (!user) {
      db.prepare("INSERT INTO users (mobile, name, role) VALUES (?, ?, ?)").run('admin', 'Administrator', 'admin');
      user = db.prepare("SELECT * FROM users WHERE mobile = ?").get('admin');
    }
    res.json(user);
  } else {
    res.status(401).json({ error: "Invalid admin credentials" });
  }
});

app.get("/api/products", (req, res) => {
  const products = db.prepare("SELECT * FROM products").all();
  res.json(products);
});

app.post("/api/products", (req, res) => {
  const { name, description, price, category, image_url } = req.body;
  const result = db.prepare("INSERT INTO products (name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?)").run(name, description, price, category, image_url);
  res.json({ id: result.lastInsertRowid });
});

app.delete("/api/products/:id", (req, res) => {
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

app.patch("/api/products/:id/availability", (req, res) => {
  const { is_available } = req.body;
  db.prepare("UPDATE products SET is_available = ? WHERE id = ?").run(is_available ? 1 : 0, req.params.id);
  res.json({ success: true });
});

app.get("/api/settings", (req, res) => {
  const upi_id = db.prepare("SELECT value FROM settings WHERE key = 'upi_id'").get();
  res.json({ upi_id: upi_id?.value });
});

app.post("/api/settings", (req, res) => {
  const { upi_id } = req.body;
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('upi_id', ?)").run(upi_id);
  res.json({ success: true });
});

app.post("/api/orders", (req, res) => {
  const { user_id, items, total_amount, payment_method } = req.body;
  const info = db.prepare("INSERT INTO orders (user_id, total_amount, payment_method) VALUES (?, ?, ?)").run(user_id, total_amount, payment_method || 'UPI');
  const orderId = info.lastInsertRowid;

  const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
  for (const item of items) {
    insertItem.run(orderId, item.id, item.quantity, item.price);
  }

  res.json({ orderId });
});

app.post("/api/admin/orders", (req, res) => {
  const { customer, items, total_amount, payment_method } = req.body;
  
  // Find or create customer
  let user = db.prepare("SELECT * FROM users WHERE mobile = ?").get(customer.mobile);
  if (!user) {
    db.prepare("INSERT INTO users (mobile, name, address, role) VALUES (?, ?, ?, ?)").run(customer.mobile, customer.name, customer.address, 'customer');
    user = db.prepare("SELECT * FROM users WHERE mobile = ?").get(customer.mobile);
  } else {
    // Update address if provided
    db.prepare("UPDATE users SET address = ? WHERE id = ?").run(customer.address, user.id);
  }

  const info = db.prepare("INSERT INTO orders (user_id, total_amount, payment_method) VALUES (?, ?, ?)").run(user.id, total_amount, payment_method);
  const orderId = info.lastInsertRowid;

  const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
  for (const item of items) {
    insertItem.run(orderId, item.id, item.quantity, item.price);
  }

  res.json({ orderId });
});

app.get("/api/orders/:userId", (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, GROUP_CONCAT(p.name || ' (x' || oi.quantity || ')') as items_summary
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    JOIN products p ON oi.product_id = p.id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all(req.params.userId);
  res.json(orders);
});

app.get("/api/admin/orders", (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, u.name as user_name, u.mobile as user_mobile, u.address as user_address,
           GROUP_CONCAT(p.name || ' (x' || oi.quantity || ')') as items_summary
    FROM orders o
    JOIN users u ON o.user_id = u.id
    JOIN order_items oi ON o.id = oi.order_id
    JOIN products p ON oi.product_id = p.id
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all();
  res.json(orders);
});

app.patch("/api/admin/orders/:id", (req, res) => {
  const { status } = req.body;
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
  res.json({ success: true });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
