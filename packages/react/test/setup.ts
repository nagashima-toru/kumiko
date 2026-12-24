import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library は、vitest の globals が無いと次の 2 つを自動で行わないので、自分で行う
// - act の外で起きた状態の更新を React に警告させる
// - テストごとに、描いたものを片付ける
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
afterEach(cleanup);
