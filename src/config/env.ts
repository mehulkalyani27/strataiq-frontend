import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url(),
  VITE_CDN_BASE_URL: z.string().url(),
  VITE_MLFLOW_BASE_URL: z.string().url().default('http://localhost:5000'),
  VITE_TENANT_ID: z.string().uuid().default('00000000-0000-0000-0000-000000000001'),
  VITE_TOWER_ID: z.string().uuid().optional(),
})

const parsedEnv = envSchema.parse(import.meta.env)

export const ENV = {
  API_BASE_URL: parsedEnv.VITE_API_BASE_URL.replace(/\/$/, ''),
  CDN_BASE_URL: parsedEnv.VITE_CDN_BASE_URL.replace(/\/$/, ''),
  MLFLOW_BASE_URL: parsedEnv.VITE_MLFLOW_BASE_URL.replace(/\/$/, ''),
  TENANT_ID: parsedEnv.VITE_TENANT_ID,
  TOWER_ID: parsedEnv.VITE_TOWER_ID,
} as const
