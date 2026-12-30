import { it } from 'vitest'
import { verifyRetiredLabel } from './footballScreens'

it.each(['办校', '建设球场', '资助母队'])('职业中心退出%s，仍可特训', verifyRetiredLabel)
