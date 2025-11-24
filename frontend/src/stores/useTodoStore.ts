import { create } from 'zustand'
import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'
import { v4 as uuidv4 } from 'uuid'

export interface Todo {
    id: string
    title?: string
    text?: string
    description?: string
    dueDate?: string
    completed: boolean
    createdAt: number
    author: string
}

interface TodoData {
    title: string
    description: string
    dueDate: string
}

interface User {
    username: string
    id: number
}

interface TodoStore {
    todos: Todo[]
    isConnected: boolean
    ydoc: Y.Doc | null
    provider: WebsocketProvider | null
    yTodos: Y.Array<Todo> | null
    connect: (workspaceId: string, token: string) => void
    disconnect: () => void
    addTodo: (todoData: TodoData, user: User) => void
    toggleTodo: (index: number) => void
    deleteTodo: (index: number) => void
}

export const useTodoStore = create<TodoStore>((set, get) => ({
    todos: [],
    isConnected: false,
    ydoc: null,
    provider: null,
    yTodos: null,

    connect: (workspaceId: string, token: string) => {
        // Cleanup previous connection if any
        const { provider: oldProvider, ydoc: oldDoc } = get()
        if (oldProvider) oldProvider.destroy()
        if (oldDoc) oldDoc.destroy()

        const doc = new Y.Doc()
        const provider = new WebsocketProvider(
            'ws://localhost:1234',
            workspaceId,
            doc,
            { params: { token } }
        )
        const yTodos = doc.getArray<Todo>('todos')

        // Initial sync
        set({ todos: yTodos.toArray() })

        // Observe changes
        yTodos.observe(() => {
            set({ todos: yTodos.toArray() })
        })

        provider.on('status', (event: { status: string }) => {
            set({ isConnected: event.status === 'connected' })
        })

        provider.on('connection-error', () => {
            set({ isConnected: false })
        })

        set({
            ydoc: doc,
            provider: provider,
            yTodos: yTodos
        })
    },

    disconnect: () => {
        const { provider, ydoc } = get()
        if (provider) provider.destroy()
        if (ydoc) ydoc.destroy()
        set({
            todos: [],
            isConnected: false,
            ydoc: null,
            provider: null,
            yTodos: null
        })
    },

    addTodo: (todoData: TodoData, user: User) => {
        const { yTodos } = get()
        if (!yTodos) return

        const newTodo: Todo = {
            id: uuidv4(),
            ...todoData,
            completed: false,
            createdAt: Date.now(),
            author: user.username
        }

        yTodos.push([newTodo])
    },

    toggleTodo: (index: number) => {
        const { yTodos, ydoc, todos } = get()
        if (!yTodos || !ydoc) return

        const todo = todos[index]
        const updatedTodo: Todo = { ...todo, completed: !todo.completed }

        ydoc.transact(() => {
            yTodos.delete(index, 1)
            yTodos.insert(index, [updatedTodo])
        })
    },

    deleteTodo: (index: number) => {
        const { yTodos } = get()
        if (!yTodos) return
        yTodos.delete(index, 1)
    }
}))
