import { Router, Response } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db'
import { authenticateToken, AuthRequest } from '../middleware/auth'

const router = Router()

// Get all workspaces for user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const result = await query(
            `SELECT w.* FROM workspaces w
       JOIN workspace_members wm ON w.id = wm.workspace_id
       WHERE wm.user_id = $1`,
            [req.user!.id]
        )
        res.json(result.rows)
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

// Get workspace by ID
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params

        // Check if user is member
        const memberCheck = await query(
            'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
            [id, req.user!.id]
        )

        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ error: 'Not a member of this workspace' })
        }

        const result = await query('SELECT * FROM workspaces WHERE id = $1', [id])
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Workspace not found' })
        }

        res.json(result.rows[0])
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

// Create workspace
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { name } = req.body
        if (!name) {
            return res.status(400).json({ error: 'Workspace name required' })
        }

        const id = randomUUID()

        await query('BEGIN')
        await query(
            'INSERT INTO workspaces (id, name, owner_id) VALUES ($1, $2, $3)',
            [id, name, req.user!.id]
        )
        await query(
            'INSERT INTO workspace_members (workspace_id, user_id) VALUES ($1, $2)',
            [id, req.user!.id]
        )
        await query('COMMIT')

        res.status(201).json({ id, name, owner_id: req.user!.id })
    } catch (err) {
        await query('ROLLBACK')
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

// Join workspace
router.post('/join', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId } = req.body
        if (!workspaceId) {
            return res.status(400).json({ error: 'Workspace ID required' })
        }

        const workspace = await query('SELECT * FROM workspaces WHERE id = $1', [workspaceId])
        if (workspace.rows.length === 0) {
            return res.status(404).json({ error: 'Workspace not found' })
        }

        try {
            await query(
                'INSERT INTO workspace_members (workspace_id, user_id) VALUES ($1, $2)',
                [workspaceId, req.user!.id]
            )
            res.json(workspace.rows[0])
        } catch (err: any) {
            if (err.code === '23505') {
                return res.status(409).json({ error: 'Already a member' })
            }
            throw err
        }
    } catch (err) {
        console.error(err)
        res.status(500).json({ error: 'Internal server error' })
    }
})

export default router
