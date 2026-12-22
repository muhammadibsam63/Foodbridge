'use client';

import RegisterFlow from './RegisterFlow';

// Deep link /register/welfare: welfare type preselected, flow starts at account details.
export default function WelfareRegisterForm() {
  return <RegisterFlow initialType="welfare" />;
}
