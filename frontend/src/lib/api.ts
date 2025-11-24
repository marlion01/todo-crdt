const API_URL = 'http://localhost:1234'

export interface Workspace {
    id: string
    name: string
    owner_id: number
}

export interface UserProfile {
    id: number
    username: string
    full_name?: string
    bio?: string
    birth_date?: string
    gender?: string
}

export const fetchWorkspace = async (id: string, token: string): Promise<Workspace> => {
    const res = await fetch(`${API_URL}/workspaces/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch workspace')
    return res.json()
}

export const fetchWorkspaces = async (token: string): Promise<Workspace[]> => {
    const res = await fetch(`${API_URL}/workspaces`, {
        headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch workspaces')
    return res.json()
}

export const createWorkspace = async (name: string, token: string): Promise<Workspace> => {
    const res = await fetch(`${API_URL}/workspaces`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name })
    })
    if (!res.ok) throw new Error('Failed to create workspace')
    return res.json()
}

export const joinWorkspace = async (workspaceId: string, token: string): Promise<Workspace> => {
    const res = await fetch(`${API_URL}/workspaces/join`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ workspaceId })
    })
    if (res.status === 409) throw new Error('Already a member')
    if (!res.ok) throw new Error('Failed to join workspace')
    return res.json()
}

export const fetchUserProfile = async (token: string): Promise<UserProfile> => {
    const res = await fetch(`${API_URL}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch profile')
    return res.json()
}

export const updateUserProfile = async (
    profile: Partial<UserProfile>,
    token: string
): Promise<UserProfile> => {
    const res = await fetch(`${API_URL}/user/profile`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(profile)
    })
    if (!res.ok) throw new Error('Failed to update profile')
    return res.json()
}
