import { Router, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { query } from '../db'
import { AuthRequest } from '../middleware/auth'

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

// Register
router.post('/register', async (req, res: Response) => {
    try {
        const { username, password } = req.body
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        try {
            const result = await query(
                'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username',
                [username, hashedPassword]
            )
            res.status(201).json(result.rows[0])
        } catch (err: any) {
            if (err.code === '23505') {
                return res.status(409).json({ error: 'Username already exists' })
            }
            throw err
        }
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

// Login
router.post('/login', async (req, res: Response) => {
    try {
        const { username, password } = req.body
        const result = await query('SELECT * FROM users WHERE username = $1', [username])
        const user = result.rows[0]

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid credentials' })
        }

        const token = jwt.sign(
            { id: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        )
        res.json({ token, user: { id: user.id, username: user.username } })
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

export default router
