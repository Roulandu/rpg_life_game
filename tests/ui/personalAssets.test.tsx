import { it } from 'vitest'
import { verifyRetiredLabel } from './footballScreens'

it.each(['代步车', '跑车', '小公寓'])('职业中心退出%s，仍可特训', verifyRetiredLabel)
