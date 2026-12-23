import axios from 'axios'

export type ApiService = {
  id: string
  name: string
  description: string
  durationMinutes: number
  price: number
  discountPrice: number | null
  imageUrl: string | null
  isSamplePrice: boolean
  category: { name: string }
}

export type ApiPackage = {
  id: string
  slug: string
  name: string
  description: string
  discountPercent: number
  imageUrl: string | null
  subtotal: number
  discountAmount: number
  totalAmount: number
  durationMinutes: number
  services: { quantity: number; service: ApiService }[]
}

export type ApiOffer = {
  id: string
  code: string
  title: string
  description: string
  discountPercent: number
  maxDiscount: number | null
  validUntil: string
}

export type ValidatedOffer = {
  code: string
  title: string
  discountPercent: number
  discountAmount: number
  totalAmount: number
}

type ApiResponse<T> = {
  success: boolean
  data: T
  message?: string
}

type AuthResponse = {
  token: string
  user: { id: string; email: string; role: string; name?: string }
}

const tokenKey = 'luxe_access_token'
const userKey = 'luxe_session_user'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(tokenKey)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  response => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? ''
      const isAuthEndpoint = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')
      if (!isAuthEndpoint && sessionStorage.getItem(tokenKey)) {
        clearSession()
      }
    }
    return Promise.reject(error)
  },
)

function saveSession(session: AuthResponse) {
  sessionStorage.setItem(tokenKey, session.token)
  sessionStorage.setItem(userKey, JSON.stringify(session.user))
  window.dispatchEvent(new Event('luxe-session-change'))
}

export function getSession() {
  const token = sessionStorage.getItem(tokenKey)
  const rawUser = sessionStorage.getItem(userKey)
  if (!token || !rawUser) return null
  try {
    return { token, user: JSON.parse(rawUser) as AuthResponse['user'] }
  } catch {
    sessionStorage.removeItem(tokenKey)
    sessionStorage.removeItem(userKey)
    return null
  }
}

export function clearSession() {
  sessionStorage.removeItem(tokenKey)
  sessionStorage.removeItem(userKey)
  window.dispatchEvent(new Event('luxe-session-change'))
}

export async function fetchServices() {
  const response = await api.get<ApiResponse<ApiService[]>>('/services')
  return response.data.data
}

export async function fetchPackages() {
  const response = await api.get<ApiResponse<ApiPackage[]>>('/packages')
  return response.data.data
}

export async function fetchOffers() {
  const response = await api.get<ApiResponse<ApiOffer[]>>('/offers')
  return response.data.data
}

export async function validateOffer(code: string, serviceIds: string[]) {
  const response = await api.post<ApiResponse<ValidatedOffer>>('/offers/validate', { code, serviceIds })
  return response.data.data
}

export async function registerCustomer(input: { name: string; email: string; password: string; phone: string }) {
  const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', input)
  saveSession(response.data.data)
  return response.data.data
}

export async function loginCustomer(input: { email: string; password: string; phone?: string }) {
  const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', input)
  saveSession(response.data.data)
  return response.data.data
}

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data.message || error.message || 'The request could not be completed.'
  }
  return error instanceof Error ? error.message : 'The request could not be completed.'
}
