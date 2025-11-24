import React, { useRef } from 'react'
import { useAuth } from './AuthContext'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useVirtualizer } from '@tanstack/react-virtual'
import { fetchWorkspaces, createWorkspace, joinWorkspace } from './lib/api'

export default function WorkspaceList() {
    const [newWorkspaceName, setNewWorkspaceName] = React.useState('')
    const [joinWorkspaceId, setJoinWorkspaceId] = React.useState('')
    const [error, setError] = React.useState('')
    const { token, logout, user } = useAuth()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    const { data: workspaces = [], isLoading } = useQuery({
        queryKey: ['workspaces'],
        queryFn: () => fetchWorkspaces(token!),
        enabled: !!token
    })

    const createMutation = useMutation({
        mutationFn: (name: string) => createWorkspace(name, token!),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['workspaces'] })
            setNewWorkspaceName('')
        },
        onError: (err: Error) => setError(err.message)
    })

    const joinMutation = useMutation({
        mutationFn: (id: string) => joinWorkspace(id, token!),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['workspaces'] })
            setJoinWorkspaceId('')
        },
        onError: (err: Error) => setError(err.message)
    })

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        createMutation.mutate(newWorkspaceName)
    }

    const handleJoin = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        joinMutation.mutate(joinWorkspaceId)
    }

    // Virtual scrolling setup
    const parentRef = useRef<HTMLDivElement>(null)

    const rowVirtualizer = useVirtualizer({
        count: workspaces.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 120,
        overscan: 5
    })

    return (
        <div className="workspace-container">
            <header className="app-header">
                <h1>My Workspaces</h1>
                <div className="user-info">
                    <span>{user?.username}</span>
                    <button onClick={() => navigate('/settings')} className="settings-btn">⚙️ Settings</button>
                    <button onClick={logout} className="logout-btn">Logout</button>
                </div>
            </header>

            {error && <div className="error-message">{error}</div>}

            <div className="workspace-actions">
                <div className="action-card">
                    <h3>Create New Workspace</h3>
                    <form onSubmit={handleCreate}>
                        <input
                            type="text"
                            value={newWorkspaceName}
                            onChange={(e) => setNewWorkspaceName(e.target.value)}
                            placeholder="Workspace Name"
                            required
                        />
                        <button type="submit" className="add-btn" disabled={createMutation.isPending}>
                            {createMutation.isPending ? 'Creating...' : 'Create'}
                        </button>
                    </form>
                </div>

                <div className="action-card">
                    <h3>Join Workspace</h3>
                    <form onSubmit={handleJoin}>
                        <input
                            type="text"
                            value={joinWorkspaceId}
                            onChange={(e) => setJoinWorkspaceId(e.target.value)}
                            placeholder="Workspace ID"
                            required
                        />
                        <button type="submit" className="add-btn" disabled={joinMutation.isPending}>
                            {joinMutation.isPending ? 'Joining...' : 'Join'}
                        </button>
                    </form>
                </div>
            </div>

            {isLoading ? (
                <div className="loading">Loading workspaces...</div>
            ) : workspaces.length === 0 ? (
                <p className="no-workspaces">No workspaces yet. Create or join one!</p>
            ) : (
                <div
                    ref={parentRef}
                    className="workspace-virtual-container"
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
                            const ws = workspaces[virtualRow.index]
                            return (
                                <div
                                    key={virtualRow.key}
                                    data-index={virtualRow.index}
                                    ref={rowVirtualizer.measureElement}
                                    className="workspace-card-virtual"
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualRow.start}px)`
                                    }}
                                    onClick={() => navigate(`/workspace/${ws.id}`)}
                                >
                                    <h3>{ws.name}</h3>
                                    <p className="workspace-id">ID: {ws.id}</p>
                                    <span className="enter-hint">Click to enter →</span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
