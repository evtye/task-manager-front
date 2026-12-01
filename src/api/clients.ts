import { createApi } from './http';

export const usersApi = createApi(import.meta.env.VITE_USERS_API_URL || 'http://localhost:8081');
export const tasksApi = createApi(import.meta.env.VITE_TASKS_API_URL || 'http://localhost:8082');
