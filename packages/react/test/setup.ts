import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// vitest の globals を使わないので、Testing Library の片付けは自分で呼ぶ
afterEach(cleanup);
