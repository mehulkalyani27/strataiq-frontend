import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url(),
  VITE_CDN_BASE_URL: z.string().url(),
  VITE_MLFLOW_BASE_URL: z.string().url().default('http://localhost:5000'),
})

const parsedEnv = envSchema.parse(import.meta.env)

export const ENV = {
  API_BASE_URL: parsedEnv.VITE_API_BASE_URL.replace(/\/$/, ''),
  CDN_BASE_URL: parsedEnv.VITE_CDN_BASE_URL.replace(/\/$/, ''),
  MLFLOW_BASE_URL: parsedEnv.VITE_MLFLOW_BASE_URL.replace(/\/$/, ''),
} as const
