import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import * as crypto from "crypto";
import pino from 'pino';
import pinoPretty from 'pino-pretty';

const app = express();
const logger = pino(pinoPretty());
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Настройка Multer с увеличенным лимитом на размер файлов (50 МБ), чтобы не было ошибки 413
const upload = multer({
    dest: 'uploads/',
    limits: { fileSize: 50 * 1024 * 1024 }
});

// Раздача статики для картинок
app.use('/uploads', express.static(uploadsDir));
app.use(cors());

// Настройка парсеров
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Заголовки ответа по умолчанию
app.use((req, res, next) => {
    res.setHeader('Content-Type', 'application/json');
    next();
});

// Стартовая база тикетов
let tickets = [
    {
        id: crypto.randomUUID(),
        name: "Поменять краску в принтере, ком. 404",
        description: "Принтер HP LJ-1210, картриджи на складе",
        status: false,
        created: Date.now(),
    },
    {
        id: crypto.randomUUID(),
        name: "Переустановить Windows, PC-Hall24",
        description: "",
        status: false,
        created: Date.now(),
    },
    {
        id: crypto.randomUUID(),
        name: "Установить обновление KB-31642dv3875",
        description: "Вышло критическое обновление для Windows",
        status: false,
        created: Date.now(),
    },
];

/* ==========================================================================
   НОВЫЕ ЭНДПОИНТЫ 
   ========================================================================== */

// 1. GET /files - Получение списка всех файлов на сервере
app.get('/files', (request, response) => {
    try {
        const diskFiles = fs.readdirSync(uploadsDir);
        const fileList = diskFiles.map(file => ({
            id: file,
            filename: file,
            path: `/uploads/${file}`
        }));
        return response.json(fileList);
    } catch (error) {
        logger.error(`Error reading files: ${error.message}`);
        return response.status(500).json({ error: error.message });
    }
});

// 2. GET /files/:id - Получение одного файла по id 
app.get('/files/:id', (request, response) => {
    const filePath = path.join(uploadsDir, request.params.id);
    if (fs.existsSync(filePath)) {
        return response.json({
            id: request.params.id,
            filename: request.params.id,
            path: `/uploads/${request.params.id}`
        });
    } else {
        return response.status(404).json({ message: "File not found" });
    }
});

// 3. POST /files - Создание/загрузка файла через FormData
app.post('/files', upload.single('file'), (request, response) => {
    if (!request.file) {
        return response.status(400).json({ message: "No file uploaded" });
    }
    const fileInfo = {
        id: request.file.filename,
        filename: request.file.originalname,
        path: `/uploads/${request.file.filename}`
    };
    logger.info(`File uploaded via REST API: ${fileInfo.filename}`);
    return response.json(fileInfo);
});

// 4. DELETE /files/:id - Удаление файла с сервера по id
app.delete('/files/:id', (request, response) => {
    const filePath = path.join(uploadsDir, request.params.id);
    if (fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath);
            logger.info(`File deleted via REST API: ${request.params.id}`);
            return response.status(204).end();
        } catch (err) {
            return response.status(500).json({ error: "Could not delete file" });
        }
    } else {
        return response.status(404).json({ message: "File not found" });
    }
});


/* ==========================================================================
   СТАРЫЕ МЕТОДЫ (НЕ ТРОГАЕМ, ЧТОБЫ НИЧЕГО НЕ СЛОМАЛОСЬ НА ФРОНТЕ)
   ========================================================================== */

// Изолированный роут для мультипарт-запросов (загрузка файлов по старому методу)
app.post('/', (request, response, next) => {
    if (request.query.method === 'createFile') {
        return upload.single('file')(request, response, (err) => {
            if (err) {
                logger.error(`Multer error: ${err.message}`);
                return response.status(500).send(JSON.stringify({ error: err.message })).end();
            }
            if (!request.file) {
                return response.status(400).send(JSON.stringify({ message: "No file uploaded" })).end();
            }

            const fileInfo = {
                id: request.file.filename,
                filename: request.file.originalname,
                path: `/uploads/${request.file.filename}`
            };
            logger.info(`File uploaded successfully: ${fileInfo.filename}`);

            return response.send(JSON.stringify(fileInfo)).end();
        });
    }
    next();
});

// Глобальный обработчик для остальных API-запросов
app.use(async (request, response) => {
    const { method, id } = request.query;
    switch (method) {
        case "allTickets":
            logger.info('All tickets has been called');
            response.send(JSON.stringify(tickets)).end();
            break;

        case "ticketById": {
            const ticket = tickets.find((ticket) => ticket.id === id);
            if (!ticket) {
                response.status(404).send(JSON.stringify({ message: "Ticket not found" })).end();
                break;
            }
            response.send(JSON.stringify(ticket)).end();
            break;
        }

        case "createTicket": {
            try {
                const createData = request.body;
                const newTicket = {
                    id: crypto.randomUUID(),
                    name: createData.name,
                    status: false,
                    description: createData.description || "",
                    created: Date.now(),
                    path: createData.path || ""
                };
                tickets.push(newTicket);
                logger.info(`New ticket created: ${JSON.stringify(newTicket)}`);
                response.send(JSON.stringify(newTicket)).end();
            } catch (error) {
                logger.error(`Error creating new ticket: ${error.message}`);
                response.status(500).send(JSON.stringify({ error: error.message }));
            }
            break;
        }

        case "deleteById": {
            const ticket = tickets.find((ticket) => ticket.id === id);
            if (ticket) {
                tickets = tickets.filter((ticket) => ticket.id !== id);
                logger.info(`Ticket deleted: ${JSON.stringify(ticket)}`);
                response.status(204).end();
            } else {
                logger.warn(`Ticket not found: ${id}`);
                response.status(404).send(JSON.stringify({ message: "Ticket not found" })).end();
            }
            break;
        }

        case "deleteFile": {
            const filePath = path.join(uploadsDir, id);
            if (fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                    logger.info(`File deleted from disk: ${id}`);
                    response.status(204).end();
                } catch (err) {
                    logger.error(`Error deleting file: ${err.message}`);
                    response.status(500).send(JSON.stringify({ error: "Could not delete file" })).end();
                }
            } else {
                logger.warn(`File not found on disk: ${id}`);
                response.status(404).send(JSON.stringify({ message: "File not found" })).end();
            }
            break;
        }

        case "updateById": {
            const ticket = tickets.find((ticket) => ticket.id === id);
            const updateData = request.body;

            if (ticket) {
                const oldPath = ticket.path;
                Object.assign(ticket, updateData);

                // Фикс, чтобы картинка не слетала при переключении статуса (чекбокса)
                if (updateData.path === undefined && oldPath) {
                    ticket.path = oldPath;
                }

                logger.info(`Ticket updated: ${JSON.stringify(ticket)}`);
                response.send(JSON.stringify(tickets));
            } else {
                logger.warn(`Ticket not found: ${id}`);
                response.status(404).send(JSON.stringify({ message: "Ticket not found" })).end();
            }
            break;
        }

        case "allFiles": {
            try {
                const diskFiles = fs.readdirSync(uploadsDir);
                const fileList = diskFiles.map(file => ({
                    id: file,
                    filename: file,
                    path: `/uploads/${file}`
                }));
                response.send(JSON.stringify(fileList)).end();
            } catch (error) {
                logger.error(`Error reading uploads directory: ${error.message}`);
                response.status(500).send(JSON.stringify({ error: error.message })).end();
            }
            break;
        }

        default:
            logger.warn(`Unknown method: ${method}`);
            response.status(404).end();
            break;
    }
});

const port = process.env.PORT || 7070;

const bootstrap = async () => {
    try {
        app.listen(port, () =>
            logger.info(`Server has been started on http://localhost:${port}`)
        );
    } catch (error) {
        console.error(error);
    }
};

bootstrap();