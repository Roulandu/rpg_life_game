import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Vitest 使用显式导入，Testing Library 不会从全局获得 afterEach。
afterEach(cleanup)
