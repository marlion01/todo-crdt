import React, { useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useAuth } from './AuthContext'
import { useUIStore } from './stores/useUIStore'
import { useTodoStore } from './stores/useTodoStore'
import { fetchWorkspace } from './lib/api'

function TodoApp() {
    const { user, token, logout } = useAuth()
    const { workspaceId } = useParams<{ workspaceId: string }>()
    const navigate = useNavigate()

    // Zustand Stores
    const { todoForm, setTodoForm, resetTodoForm } = useUIStore()
    const { todos, isConnected, connect, disconnect, addTodo, toggleTodo, deleteTodo } = useTodoStore()

    // TanStack Query for Workspace Info
    const { data: workspace, isError } = useQuery({
        queryKey: ['workspace', workspaceId],
        queryFn: () => fetchWorkspace(workspaceId!, token!),
        enabled: !!token && !!workspaceId,
        retry: false
    })

    useEffect(() => {
        if (isError) {
            navigate('/')
        }
    }, [isError, navigate])

    useEffect(() => {
        if (token && workspaceId) {
            connect(workspaceId, token)
        }
        return () => {
            disconnect()
        }
    }, [token, workspaceId, connect, disconnect])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setTodoForm({ [name]: value })
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!todoForm.title.trim() || !user) return

        addTodo(todoForm, user)
        resetTodoForm()
    }

    const copyToClipboard = () => {
        if (workspaceId) {
            navigator.clipboard.writeText(workspaceId)
            alert('Workspace ID copied to clipboard!')
        }
    }

    const formatDate = (dateString?: string) => {
        if (!dateString) return ''
        return new Date(dateString).toLocaleString()
    }

    // Virtual scrolling setup
    const parentRef = useRef<HTMLDivElement>(null)

    const rowVirtualizer = useVirtualizer({
        count: todos.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 100,
        overscan: 5
    })

    return (
        <div className="app">
            <header className="app-header">
                <div className="header-left">
                    <button onClick={() => navigate('/')} className="back-btn">← Back</button>
                    <div className="workspace-header-info">
                        <h1>{workspace ? workspace.name : 'Loading...'}</h1>
                        <div className="workspace-id-display" onClick={copyToClipboard} title="Click to copy ID">
                            <span>ID: {workspaceId}</span>
                            <span className="copy-icon">📋</span>
                        </div>
                    </div>
                </div>
                <div className="user-info">
                    <span>Hello, {user?.username}</span>
                    <button onClick={logout} className="logout-btn">Logout</button>
                </div>
            </header>

            <div className="todo-container">
                <form className="todo-form" onSubmit={handleSubmit}>
                    <div className="form-row">
                        <input
                            type="text"
                            name="title"
                            value={todoForm.title}
                            onChange={handleInputChange}
                            placeholder="Task Title"
                            className="input-title"
                            required
                        />
                        <input
                            type="datetime-local"
                            name="dueDate"
                            value={todoForm.dueDate}
                            onChange={handleInputChange}
                            className="input-date"
                        />
                    </div>
                    <textarea
                        name="description"
                        value={todoForm.description}
                        onChange={handleInputChange}
                        placeholder="Description (optional)"
                        className="input-desc"
                        rows={2}
                    />
                    <button type="submit" className="add-btn full-width">Add Task</button>
                </form>

                <div
                    ref={parentRef}
                    className="todo-virtual-container"
                    style={{
                        height: '500px',
                        overflow: 'auto'
                    }}
                >
                    <div
                        style={{
                            height: `${rowVirtualizer.getTotalSize()}px`,
                            width: '100%',
                            position: 'relative'
                        }}
                    >
                        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                            const todo = todos[virtualRow.index]
                            const index = virtualRow.index

                            return (
                                <div
                                    key={virtualRow.key}
                                    data-index={virtualRow.index}
                                    ref={rowVirtualizer.measureElement}
                                    className={`todo-item-virtual ${todo.completed ? 'completed' : ''}`}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualRow.start}px)`
                                    }}
                                >
                                    <div className="todo-checkbox-wrapper">
                                        <input
                                            type="checkbox"
                                            className="checkbox"
                                            checked={todo.completed}
                                            onChange={() => toggleTodo(index)}
                                        />
                                    </div>
                                    <div className="todo-content">
                                        <div className="todo-header">
                                            <span className="todo-title">{todo.title || todo.text}</span>
                                            {todo.dueDate && (
                                                <span className="todo-due-date">
                                                    📅 {formatDate(todo.dueDate)}
                                                </span>
                                            )}
                                        </div>
                                        {todo.description && <p className="todo-desc">{todo.description}</p>}
                                        <div className="todo-footer">
                                            {todo.author && <span className="todo-author">by {todo.author}</span>}
                                        </div>
                                    </div>
                                    <button
                                        className="delete-btn"
                                        onClick={() => deleteTodo(index)}
                                        title="Delete"
                                    >
                                        ✕
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="status-bar">
                    <span>{todos.length} items</span>
                    <div className="connection-status">
                        <div className={`status-dot ${isConnected ? 'connected' : ''}`} />
                        <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default TodoApp
