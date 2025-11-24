import { create } from 'zustand'

interface TodoForm {
    title: string
    description: string
    dueDate: string
}

interface UIStore {
    todoForm: TodoForm
    setTodoForm: (formData: Partial<TodoForm>) => void
    resetTodoForm: () => void
    isSidebarOpen: boolean
    toggleSidebar: () => void
}

export const useUIStore = create<UIStore>((set) => ({
    todoForm: {
        title: '',
        description: '',
        dueDate: ''
    },
    setTodoForm: (formData) => set((state) => ({
        todoForm: { ...state.todoForm, ...formData }
    })),
    resetTodoForm: () => set({
        todoForm: { title: '', description: '', dueDate: '' }
    }),

    // Other UI states can go here
    isSidebarOpen: false,
    toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
}))
