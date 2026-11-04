import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '@/services/api/client'
import { useAuthStore } from '@/store/authStore'

interface LoginPayload { username: string; password: string }
interface AuthResult { token: string; username: string; email: string; roles: string[] }

export function useLogin() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  return useMutation({
    mutationFn: (payload: LoginPayload) =>
      apiClient.post<AuthResult>('/auth/login', payload).then((r) => r.data),
    onSuccess: ({ token, username, email, roles }) => {
      setAuth(token, { username, email, roles })
      navigate('/dashboard')
    },
  })
}
