import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { jwtDecode } from 'jwt-decode'

interface User {
    id: number
    username: string
    exp: number
}

interface AuthContextType {
    user: User | null
    token: string | null
    login: (username: string, password: string) => Promise<any>
    register: (username: string, password: string) => Promise<any>
    logout: () => void
    loading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null)
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (token) {
            try {
                const decoded = jwtDecode<User>(token)
                // Check expiration
                if (decoded.exp * 1000 < Date.now()) {
                    logout()
                } else {
                    setUser(decoded)
                }
            } catch (e) {
                logout()
            }
        }
        setLoading(false)
    }, [token])

    const login = async (username: string, password: string) => {
        const res = await fetch('http://localhost:1234/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        })

        if (!res.ok) {
            const error = await res.json()
            throw new Error(error.error || 'Login failed')
        }

        const data = await res.json()
        localStorage.setItem('token', data.token)
        setToken(data.token)
        return data.user
    }

    const register = async (username: string, password: string) => {
        const res = await fetch('http://localhost:1234/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        })

        if (!res.ok) {
            const error = await res.json()
            throw new Error(error.error || 'Registration failed')
        }

        return await res.json()
    }

    const logout = () => {
        localStorage.removeItem('token')
        setToken(null)
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider')
    }
    return context
}
