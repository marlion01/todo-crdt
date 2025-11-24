import WebSocket from 'ws'
import http from 'http'
import express from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
// @ts-ignore
import { setupWSConnection } from 'y-websocket/bin/utils'
import * as Y from 'yjs'
import { query } from './db'
import authRoutes from './routes/auth'
import workspaceRoutes from './routes/workspaces'
import userRoutes from './routes/user'

const app = express()
const port = process.env.PORT || 1234
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

app.use(cors())
app.use(express.json())

// Routes
app.use('/auth', authRoutes)
app.use('/workspaces', workspaceRoutes)
app.use('/user', userRoutes)

// Persistence implementation
const utils = require('y-websocket/bin/utils')

// Helper: sync todo items to searchable table
async function syncTodoItems(docName: string, ydoc: Y.Doc) {
    try {
        const yTodos = ydoc.getArray<any>('todos')
        const todos = yTodos.toArray()
        // Delete existing items for this workspace
        await query('DELETE FROM todo_items WHERE workspace_id = $1', [docName])
        // Insert each todo
        for (const todo of todos) {
            await query(
                `INSERT INTO todo_items (id, workspace_id, title, description, due_date, completed, author, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                    todo.id,
                    docName,
                    todo.title ?? todo.text ?? null,
                    todo.description ?? null,
                    todo.dueDate ? new Date(todo.dueDate) : null,
                    todo.completed,
                    todo.author ?? null,
                    todo.createdAt
                ]
            )
        }
    } catch (e) {
        console.error('Error syncing todo_items for', docName, e)
    }
}

utils.setPersistence({
    bindState: async (docName: string, ydoc: Y.Doc) => {
        try {
            const res = await query('SELECT data FROM documents WHERE name = $1', [docName])
            if (res.rows.length > 0) {
                const binary = res.rows[0].data
                Y.applyUpdate(ydoc, new Uint8Array(binary))
            }
        } catch (err) {
            console.error('Error loading document:', err)
        }

        ydoc.on('update', async (update: Uint8Array) => {
            try {
                const state = Y.encodeStateAsUpdate(ydoc)
                await query(
                    `INSERT INTO documents (name, data) VALUES ($1, $2)
           ON CONFLICT (name) DO UPDATE SET data = $2`,
                    [docName, Buffer.from(state)]
                )
                // Keep searchable table in sync
                await syncTodoItems(docName, ydoc)
            } catch (err) {
                console.error('Error saving document:', err)
            }
        })
    },
    writeState: async (docName: string, ydoc: Y.Doc) => {
        try {
            const state = Y.encodeStateAsUpdate(ydoc)
            await query(
                `INSERT INTO documents (name, data) VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET data = $2`,
                [docName, Buffer.from(state)]
            )
            // Sync searchable todos as well
            await syncTodoItems(docName, ydoc)
        } catch (err) {
            console.error('Error writing state:', err)
        }
    }
})

const server = http.createServer(app)
const wss = new WebSocket.Server({ noServer: true })

wss.on('connection', setupWSConnection)

server.on('upgrade', async (request, socket, head) => {
    const url = new URL(request.url!, `http://${request.headers.host}`)
    const token = url.searchParams.get('token')
    const docName = request.url!.split('?')[0].slice(1)

    if (!token) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n')
        socket.destroy()
        return
    }

    jwt.verify(token, JWT_SECRET, async (err, user: any) => {
        if (err) {
            socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
            socket.destroy()
            return
        }

        // Check if user is member of the workspace
        if (docName) {
            try {
                const memberCheck = await query(
                    'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
                    [docName, user.id]
                )
                if (memberCheck.rows.length === 0) {
                    socket.write('HTTP/1.1 403 Forbidden (Not a member)\r\n\r\n')
                    socket.destroy()
                    return
                }
            } catch (dbErr) {
                console.error('DB Error during upgrade:', dbErr)
                socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n')
                socket.destroy()
                return
            }
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request)
        })
    })
})

server.listen(port, () => {
    console.log(`Server listening on port ${port}`)
})
