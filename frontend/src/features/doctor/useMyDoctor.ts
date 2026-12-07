import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api'
import type { Doctor } from '../../shared/types'

export const useMyDoctor = () =>
  useQuery({ queryKey: ['doctor', 'me'], queryFn: async () => (await api.get<Doctor>('/doctors/me')).data })
