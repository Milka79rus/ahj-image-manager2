import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import * as crypto from "crypto";
import pino from "pino";
import pinoPretty from "pino-pretty";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, "db.json");

const app = express();
const logger = pino(pinoPretty());

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify([]));

// --- Вспомогательные функции ---
function loadTickets() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveTickets(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

// --- Настройки ---
const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 50 * 1024 * 1024 },
});
app.use(cors());
app.use(bodyParser.json({ limit: "50mb" }));
app.use("/uploads", express.static(uploadsDir));

// --- Эндпоинты ФАЙЛОВ ---
app.get("/files", (req, res) => {
  const diskFiles = fs.readdirSync(uploadsDir);
  res.json(
    diskFiles.map((f) => ({ id: f, filename: f, path: `/uploads/${f}` })),
  );
});

app.post("/files", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file" });
  res.json({
    id: req.file.filename,
    filename: req.file.originalname,
    path: `/uploads/${req.file.filename}`,
  });
});

app.delete("/files/:id", (req, res) => {
  const filePath = path.join(uploadsDir, req.params.id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    res.status(204).end();
  } else {
    res.status(404).json({ message: "Not found" });
  }
});

// --- Эндпоинты ТИКЕТОВ (REST) ---
app.get("/tickets", (req, res) => {
  res.json(loadTickets());
});

app.get("/tickets/:id", (req, res) => {
  const ticket = loadTickets().find((t) => t.id === req.params.id);
  ticket ? res.json(ticket) : res.status(404).json({ message: "Not found" });
});

app.post("/tickets", (req, res) => {
  const tickets = loadTickets();
  const newTicket = {
    id: crypto.randomUUID(),
    ...req.body,
    status: false,
    created: Date.now(),
  };
  tickets.push(newTicket);
  saveTickets(tickets);
  res.status(201).json(newTicket);
});

app.post("/tickets/:id", (req, res) => {
  let tickets = loadTickets();
  const index = tickets.findIndex((t) => t.id === req.params.id);
  if (index !== -1) {
    tickets[index] = { ...tickets[index], ...req.body };
    saveTickets(tickets);
    res.json(tickets);
  } else {
    res.status(404).json({ message: "Not found" });
  }
});

app.delete("/tickets/:id", (req, res) => {
  let tickets = loadTickets().filter((t) => t.id !== req.params.id);
  saveTickets(tickets);
  res.status(204).end();
});

const port = process.env.PORT || 7070;
app.listen(port, () =>
  logger.info(`Server started on http://localhost:${port}`),
);
