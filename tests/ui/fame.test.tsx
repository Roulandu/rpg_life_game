import { it } from 'vitest'
import { verifyRetiredLabel } from './footballScreens'

it.each(['商业巨星', '维护隐私', '亲友求助'])('职业中心退出%s，仍可特训', verifyRetiredLabel)
