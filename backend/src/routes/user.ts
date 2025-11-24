import { Router, Response } from 'express'
import { query } from '../db'
import { authenticateToken, AuthRequest } from '../middleware/auth'

const router = Router()

// Get user profile
router.get('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const result = await query(
            `SELECT u.id, u.username, p.full_name, p.bio, p.birth_date, p.gender
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
            [req.user!.id]
        )

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' })
        }

        res.json(result.rows[0])
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

// Update user profile
router.put('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { full_name, bio, birth_date, gender } = req.body

        // Upsert profile
        await query(
            `INSERT INTO user_profiles (user_id, full_name, bio, birth_date, gender)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) 
       DO UPDATE SET full_name = $2, bio = $3, birth_date = $4, gender = $5`,
            [req.user!.id, full_name, bio, birth_date, gender]
        )

        // Return updated profile
        const result = await query(
            `SELECT u.id, u.username, p.full_name, p.bio, p.birth_date, p.gender
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
            [req.user!.id]
        )

        res.json(result.rows[0])
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

export default router
