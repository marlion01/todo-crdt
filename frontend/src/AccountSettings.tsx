import React, { useState } from 'react'
import { useAuth } from './AuthContext.tsx'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchUserProfile, updateUserProfile } from './lib/api'

export default function AccountSettings() {
    const { token, logout, user } = useAuth()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const { data: profile, isLoading } = useQuery({
        queryKey: ['userProfile'],
        queryFn: () => fetchUserProfile(token!),
        enabled: !!token
    })

    const [formData, setFormData] = useState({
        full_name: '',
        bio: '',
        birth_date: '',
        gender: ''
    })

    React.useEffect(() => {
        if (profile) {
            setFormData({
                full_name: profile.full_name || '',
                bio: profile.bio || '',
                birth_date: profile.birth_date || '',
                gender: profile.gender || ''
            })
        }
    }, [profile])

    const updateMutation = useMutation({
        mutationFn: (data: typeof formData) => updateUserProfile(data, token!),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['userProfile'] })
            setSuccess('Profile updated successfully!')
            setTimeout(() => setSuccess(''), 3000)
        },
        onError: (err: Error) => setError(err.message)
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        updateMutation.mutate(formData)
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }))
    }

    if (isLoading) {
        return <div className="loading">Loading profile...</div>
    }

    return (
        <div className="account-settings-container">
            <header className="app-header">
                <div className="header-left">
                    <button onClick={() => navigate('/')} className="back-btn">← Back</button>
                    <h1>Account Settings</h1>
                </div>
                <div className="user-info">
                    <span>{user?.username}</span>
                    <button onClick={logout} className="logout-btn">Logout</button>
                </div>
            </header>

            <div className="settings-card">
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                <form onSubmit={handleSubmit} className="settings-form">
                    <div className="form-section">
                        <h2>Profile Information</h2>

                        <div className="form-group">
                            <label htmlFor="full_name">Full Name</label>
                            <input
                                type="text"
                                id="full_name"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                placeholder="Enter your full name"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="bio">Bio</label>
                            <textarea
                                id="bio"
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                placeholder="Tell us about yourself"
                                rows={4}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="birth_date">Birth Date</label>
                            <input
                                type="date"
                                id="birth_date"
                                name="birth_date"
                                value={formData.birth_date}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="gender">Gender</label>
                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                            >
                                <option value="">Select gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="prefer_not_to_say">Prefer not to say</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-btn"
                        disabled={updateMutation.isPending}
                    >
                        {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </button>
                </form>
            </div>
        </div>
    )
}
